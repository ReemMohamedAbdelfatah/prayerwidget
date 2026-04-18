const SHOP_KEY = "mascot-shop-state";
const REWARD_KEY = "mascot-shop-reward";
const PRAYER_POINTS = 10;
const SUNNAH_POINTS = 3;
const FULL_DAY_BONUS = 20;
const TOTAL_DAILY_PRAYERS = 5;

const CATALOG = [
  {
    id: "outfit-none",
    name: "Default Outfit",
    price: 0,
    icon: "./animateMascot/thinking.svg",
    asset: "",
  },
  {
    id: "outfit-kofie",
    name: "Kofie Outfit",
    price: 1200,
    icon: "./shop/kofie.svg",
    asset: "./shop/kofie.svg",
  },
  {
    id: "outfit-eid-thobe",
    name: "Eid Thobe",
    price: 2600,
    icon: "./shop/Eid%20thobe.svg",
    asset: "./shop/Eid%20thobe.svg",
  },
  {
    id: "outfit-ahlan-ramadan",
    name: "Ahlan Ramadan",
    price: 3000,
    icon: "./shop/Ahlan%20Ramadan.svg",
    asset: "./shop/Ahlan%20Ramadan.svg",
  },
  {
    id: "outfit-ramadan-blink",
    name: "Ramadan Blink",
    price: 3400,
    icon: "./shop/Ramadan-blink.svg",
    asset: "./shop/Ramadan-blink.svg",
  },
  {
    id: "outfit-without-headcover",
    name: "Without Headcover",
    price: 2800,
    icon: "./shop/without_headcover.svg",
    asset: "./shop/without_headcover.svg",
  },
];

const VALID_IDS = new Set(CATALOG.map((item) => item.id));
const LEGACY_ITEM_TO_OUTFIT = {
  "none-kofie": "outfit-none",
  "none-thobe": "outfit-none",
  "kufiya-white": "outfit-kofie",
  "kufiya-black": "outfit-kofie",
  "kufiya-special": "outfit-kofie",
  "thobe-white": "outfit-eid-thobe",
  "thobe-eid": "outfit-eid-thobe",
};

function defaultState() {
  return {
    wallet: 0,
    owned: ["outfit-none"],
    equippedOutfit: "outfit-none",
  };
}

function normalizeState(parsed) {
  const owned = normalizeOwned(parsed?.owned);
  return {
    wallet: Number.isFinite(parsed?.wallet) ? Math.max(0, parsed.wallet) : 0,
    owned,
    equippedOutfit: normalizeEquipped(parsed, owned),
  };
}

function normalizeOwned(ids) {
  const mapped = (Array.isArray(ids) ? ids : [])
    .map((id) => LEGACY_ITEM_TO_OUTFIT[id] || id)
    .filter((id) => VALID_IDS.has(id));

  if (!mapped.includes("outfit-none")) mapped.push("outfit-none");
  return [...new Set(mapped)];
}

function normalizeEquipped(parsed, owned) {
  const direct = parsed?.equippedOutfit;
  if (typeof direct === "string" && owned.includes(direct)) return direct;

  const legacyThobe = parsed?.equipped?.thobe;
  const legacyKofie = parsed?.equipped?.kofie;
  const fallback = [legacyThobe, legacyKofie]
    .map((id) => LEGACY_ITEM_TO_OUTFIT[id] || id)
    .find((id) => owned.includes(id));

  return fallback || "outfit-none";
}

function readState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SHOP_KEY) || "null");
    if (!parsed) return defaultState();

    return normalizeState(parsed);
  } catch {
    return defaultState();
  }
}

function writeState(state) {
  localStorage.setItem(SHOP_KEY, JSON.stringify(state));
}

export function getCatalog() {
  return CATALOG;
}

export function getShopState() {
  const state = readState();
  writeState(state);
  return state;
}

export function setShopState(state) {
  const normalized = normalizeState(state);
  writeState(normalized);
  return normalized;
}

export function isOwned(itemId) {
  return getShopState().owned.includes(itemId);
}

export function buyItem(itemId) {
  const state = readState();
  const item = CATALOG.find((x) => x.id === itemId);
  if (!item) return { ok: false, reason: "Item not found" };
  if (state.owned.includes(itemId))
    return { ok: false, reason: "Already owned" };
  if (state.wallet < item.price)
    return { ok: false, reason: "Not enough coins" };

  state.wallet -= item.price;
  state.owned.push(itemId);
  writeState(state);
  return { ok: true, state };
}

export function equipItem(itemId) {
  const state = readState();
  const item = CATALOG.find((x) => x.id === itemId);
  if (!item) return { ok: false, reason: "Item not found" };
  if (!state.owned.includes(itemId))
    return { ok: false, reason: "Item not owned" };

  state.equippedOutfit = itemId;
  writeState(state);
  return { ok: true, state };
}

export function awardCoinsForProgress(dateKey, prayerCount, sunnahCount = 0) {
  try {
    const rewardState = JSON.parse(localStorage.getItem(REWARD_KEY) || "{}");
    const lastDate = rewardState.date;
    const lastPrayerCount = Number.isFinite(rewardState.prayerCount)
      ? rewardState.prayerCount
      : Number.isFinite(rewardState.count)
        ? rewardState.count
        : 0;
    const lastSunnahCount = Number.isFinite(rewardState.sunnahCount)
      ? rewardState.sunnahCount
      : 0;
    const hadFullDayBonus = Boolean(rewardState.fullDayBonusAwarded);

    const state = readState();
    const safePrayerCount = Math.max(0, Number(prayerCount) || 0);
    const safeSunnahCount = Math.max(0, Number(sunnahCount) || 0);

    let walletDelta = 0;
    let nextPrayerCount = lastPrayerCount;
    let nextSunnahCount = lastSunnahCount;
    let fullDayBonusAwarded = hadFullDayBonus;

    if (lastDate !== dateKey) {
      walletDelta += safePrayerCount * PRAYER_POINTS;
      walletDelta += safeSunnahCount * SUNNAH_POINTS;
      if (safePrayerCount >= TOTAL_DAILY_PRAYERS) {
        walletDelta += FULL_DAY_BONUS;
        fullDayBonusAwarded = true;
      } else {
        fullDayBonusAwarded = false;
      }
      nextPrayerCount = safePrayerCount;
      nextSunnahCount = safeSunnahCount;
    } else {
      // Use signed deltas so unchecking also subtracts previously earned coins.
      walletDelta += (safePrayerCount - lastPrayerCount) * PRAYER_POINTS;
      walletDelta += (safeSunnahCount - lastSunnahCount) * SUNNAH_POINTS;
      nextPrayerCount = safePrayerCount;
      nextSunnahCount = safeSunnahCount;

      if (!fullDayBonusAwarded && safePrayerCount >= TOTAL_DAILY_PRAYERS) {
        walletDelta += FULL_DAY_BONUS;
        fullDayBonusAwarded = true;
      } else if (fullDayBonusAwarded && safePrayerCount < TOTAL_DAILY_PRAYERS) {
        walletDelta -= FULL_DAY_BONUS;
        fullDayBonusAwarded = false;
      }
    }

    if (walletDelta !== 0) {
      state.wallet = Math.max(0, state.wallet + walletDelta);
      writeState(state);
    }

    localStorage.setItem(
      REWARD_KEY,
      JSON.stringify({
        date: dateKey,
        prayerCount: nextPrayerCount,
        sunnahCount: nextSunnahCount,
        fullDayBonusAwarded,
      }),
    );

    return state;
  } catch {
    return readState();
  }
}

export function getDailyRewardSummary(dateKey) {
  try {
    const rewardState = JSON.parse(localStorage.getItem(REWARD_KEY) || "{}");
    if (rewardState.date !== dateKey) {
      return {
        prayerCount: 0,
        sunnahCount: 0,
        fullDayBonusAwarded: false,
        earnedCoins: 0,
      };
    }

    const prayerCount = Number.isFinite(rewardState.prayerCount)
      ? rewardState.prayerCount
      : Number.isFinite(rewardState.count)
        ? rewardState.count
        : 0;
    const sunnahCount = Number.isFinite(rewardState.sunnahCount)
      ? rewardState.sunnahCount
      : 0;
    const fullDayBonusAwarded = Boolean(rewardState.fullDayBonusAwarded);
    const earnedCoins =
      prayerCount * PRAYER_POINTS +
      sunnahCount * SUNNAH_POINTS +
      (fullDayBonusAwarded ? FULL_DAY_BONUS : 0);

    return {
      prayerCount,
      sunnahCount,
      fullDayBonusAwarded,
      earnedCoins,
    };
  } catch {
    return {
      prayerCount: 0,
      sunnahCount: 0,
      fullDayBonusAwarded: false,
      earnedCoins: 0,
    };
  }
}
