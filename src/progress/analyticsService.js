const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function isoDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function completionForDay(prayers = []) {
  const unique = new Set(prayers);
  return Math.round((unique.size / PRAYER_NAMES.length) * 100);
}

function isDayComplete(prayers = []) {
  return new Set(prayers).size === PRAYER_NAMES.length;
}

function getCurrentAndBestStreak(history) {
  const keys = Object.keys(history).sort();
  let best = 0;
  let run = 0;
  let prev = null;

  for (const key of keys) {
    if (!isDayComplete(history[key])) {
      run = 0;
      prev = null;
      continue;
    }

    if (!prev) {
      run = 1;
    } else {
      const prevDate = new Date(prev);
      const currentDate = new Date(key);
      const dayDiff = Math.round((currentDate - prevDate) / 86400000);
      run = dayDiff === 1 ? run + 1 : 1;
    }

    prev = key;
    best = Math.max(best, run);
  }

  let latestCompletedDaysAgo = null;
  for (let i = 0; i < 3650; i++) {
    const key = isoDateDaysAgo(i);
    if (isDayComplete(history[key])) {
      latestCompletedDaysAgo = i;
      break;
    }
  }

  let current = 0;
  if (latestCompletedDaysAgo !== null) {
    for (let i = latestCompletedDaysAgo; i < 3650; i++) {
      const key = isoDateDaysAgo(i);
      if (isDayComplete(history[key])) current += 1;
      else break;
    }
  }

  return { current, best };
}

function getMostMissedPrayer(history, daysBack) {
  const misses = Object.fromEntries(PRAYER_NAMES.map((p) => [p, 0]));

  for (let i = 0; i < daysBack; i++) {
    const key = isoDateDaysAgo(i);
    const set = new Set(history[key] || []);
    for (const prayer of PRAYER_NAMES) {
      if (!set.has(prayer)) misses[prayer] += 1;
    }
  }

  return PRAYER_NAMES.reduce((a, b) => (misses[a] >= misses[b] ? a : b));
}

function buildWeeklySeries(history) {
  const data = [];
  for (let i = 6; i >= 0; i--) {
    const key = isoDateDaysAgo(i);
    const shortDay = new Date(key).toLocaleDateString("en-US", {
      weekday: "short",
    });
    data.push({
      day: shortDay,
      percent: completionForDay(history[key] || []),
    });
  }
  return data;
}

export function computeProgressAnalytics(history, daysBack = 30) {
  let totalPercent = 0;
  let completeDays = 0;

  for (let i = 0; i < daysBack; i++) {
    const key = isoDateDaysAgo(i);
    const prayers = history[key] || [];
    const pct = completionForDay(prayers);
    totalPercent += pct;
    if (isDayComplete(prayers)) completeDays += 1;
  }

  const averageCompletion = Math.round(totalPercent / Math.max(daysBack, 1));
  const { current, best } = getCurrentAndBestStreak(history);

  return {
    averageCompletion,
    completeDays,
    currentStreak: current,
    bestStreak: best,
    mostMissedPrayer: getMostMissedPrayer(history, daysBack),
    weeklySeries: buildWeeklySeries(history),
  };
}
