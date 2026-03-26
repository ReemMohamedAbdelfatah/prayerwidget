// src/location.js
// Detect location via public IP APIs (no GPS prompts)

const DEFAULT_LOCATION = {
  latitude: 30.0444,
  longitude: 31.2357,
  city: "Cairo",
  countryCode: "EG",
  timezone: "Africa/Cairo",
  source: "default",
};

/**
 * Try to detect location using public IP services.
 * Returns { latitude, longitude, city, countryCode, timezone, source }
 */
export async function getInternetLocation(timeoutMs = 6000) {
  const first = await tryIpApi(timeoutMs);
  if (first) return { ...first, source: "ipapi" };

  const second = await tryIpInfo(timeoutMs);
  if (second) return { ...second, source: "ipinfo" };

  return DEFAULT_LOCATION;
}

async function tryIpApi(timeoutMs) {
  try {
    const data = await fetchWithTimeout("https://ipapi.co/json/", timeoutMs);
    if (data?.latitude && data?.longitude) {
      return {
        latitude: data.latitude,
        longitude: data.longitude,
        city: data.city || "",
        countryCode: data.country || "",
        timezone: data.timezone || "UTC",
      };
    }
  } catch (_) {}
  return null;
}

async function tryIpInfo(timeoutMs) {
  try {
    const data = await fetchWithTimeout("https://ipinfo.io/json", timeoutMs);
    if (data?.loc) {
      const [lat, lon] = String(data.loc).split(",").map(Number);
      if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
        return {
          latitude: lat,
          longitude: lon,
          city: data.city || "",
          countryCode: data.country || "",
          timezone: data.timezone || "UTC",
        };
      }
    }
  } catch (_) {}
  return null;
}

async function fetchWithTimeout(url, timeoutMs) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

// -------- guess best calculation method by country --------
export function guessCalculationMethod(countryCode = "") {
  const map = {
    SA: "UmmAlQura",
    AE: "UmmAlQura",
    EG: "Egyptian",
    QA: "Qatar",
    KW: "Kuwait",
    PK: "Karachi",
    BD: "Karachi",
    IN: "Karachi",
    TR: "Diyanet",
    MA: "MuslimWorldLeague",
    DZ: "MuslimWorldLeague",
    TN: "MuslimWorldLeague",
    ID: "Singapore",
    MY: "Singapore",
    SG: "Singapore",
    GB: "LondonUnified",
    US: "NorthAmerica",
  };
  return map[countryCode] || "MuslimWorldLeague";
}
