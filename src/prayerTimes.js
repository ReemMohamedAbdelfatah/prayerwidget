// src/prayerTimes.js
import * as adhan from "adhan";

const PRAYER_LABELS = {
  [adhan.Prayer.Fajr]: "Fajr",
  [adhan.Prayer.Sunrise]: "Sunrise",
  [adhan.Prayer.Dhuhr]: "Dhuhr",
  [adhan.Prayer.Asr]: "Asr",
  [adhan.Prayer.Maghrib]: "Maghrib",
  [adhan.Prayer.Isha]: "Isha",
};

export function getPrayerTimes(
  latitude,
  longitude,
  method = "MuslimWorldLeague",
  timezone = null,
) {
  const now = new Date();

  // Get the current date in the location's timezone
  const dateInTimezone = timezone ? getDateInTimezone(now, timezone) : now;

  const methodFactory = adhan.CalculationMethod[method];
  const params =
    typeof methodFactory === "function"
      ? methodFactory()
      : adhan.CalculationMethod.MuslimWorldLeague();
  params.madhab = adhan.Madhab.Shafi;

  const coordinates = new adhan.Coordinates(latitude, longitude);
  const today = new adhan.PrayerTimes(coordinates, dateInTimezone, params);

  const times = {
    Fajr: today.fajr,
    Sunrise: today.sunrise,
    Dhuhr: today.dhuhr,
    Asr: today.asr,
    Maghrib: today.maghrib,
    Isha: today.isha,
  };

  const ordered = [
    { key: adhan.Prayer.Fajr, time: today.fajr },
    { key: adhan.Prayer.Sunrise, time: today.sunrise },
    { key: adhan.Prayer.Dhuhr, time: today.dhuhr },
    { key: adhan.Prayer.Asr, time: today.asr },
    { key: adhan.Prayer.Maghrib, time: today.maghrib },
    { key: adhan.Prayer.Isha, time: today.isha },
  ];

  const next = ordered.find((p) => p.time > now);
  if (next) {
    return {
      times,
      nextPrayer: PRAYER_LABELS[next.key],
      nextPrayerTime: next.time,
    };
  }

  // after Isha -> tomorrow's Fajr
  const tomorrow = new Date(dateInTimezone);
  tomorrow.setDate(dateInTimezone.getDate() + 1);
  const tmrw = new adhan.PrayerTimes(coordinates, tomorrow, params);
  return { times, nextPrayer: "Fajr", nextPrayerTime: tmrw.fajr };
}

/**
 * Get a Date object representing the current time in a specific timezone.
 * This creates a Date where the local date/time components match the target timezone.
 */
function getDateInTimezone(date, timezone) {
  try {
    // Get the date/time components in the target timezone
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value;

    // Create a new Date with these components (in local system timezone)
    // This Date will have the "wrong" absolute time, but the right local components for prayer calculation
    return new Date(
      parseInt(get("year")),
      parseInt(get("month")) - 1,
      parseInt(get("day")),
      parseInt(get("hour")),
      parseInt(get("minute")),
      parseInt(get("second")),
    );
  } catch (err) {
    // If timezone is invalid, fall back to system time
    console.error("Invalid timezone:", timezone, err);
    return date;
  }
}

export function formatTime(date) {
  if (!(date instanceof Date) || isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
