const SHOP_KEY = "mascot-shop-state";
const REWARD_KEY = "mascot-shop-reward";

const CATALOG = [
  {
    id: "outfit-none",
    name: "Default Outfit",
    price: 0,
    icon: "/assets/animateMascot/thinking.svg",
    asset: "",
  },
  {
    id: "outfit-kofie",
    name: "Kofie Outfit",
    price: 120,
    icon: "/assets/shop/kofie.svg",
    asset: "/assets/shop/kofie.svg",
  },
  {
    id: "outfit-eid-thobe",
    name: "Eid Thobe",
    price: 260,
    icon: "/assets/shop/Eid%20thobe.svg",
    asset: "/assets/shop/Eid%20thobe.svg",
  },
  {
    id: "outfit-ahlan-ramadan",
    name: "Ahlan Ramadan",
    price: 300,
    icon: "/assets/shop/Ahlan%20Ramadan.svg",
    asset: "/assets/shop/Ahlan%20Ramadan.svg",
  },
  {
    id: "outfit-ramadan-blink",
    name: "Ramadan Blink",
    price: 340,
    icon: "/assets/shop/Ramadan-blink.svg",
    asset: "/assets/shop/Ramadan-blink.svg",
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
    wallet: 160,
    owned: ["outfit-none"],
    equippedOutfit: "outfit-none",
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

    const owned = normalizeOwned(parsed.owned);
    return {
      wallet: Number.isFinite(parsed.wallet) ? parsed.wallet : 160,
      owned,
      equippedOutfit: normalizeEquipped(parsed, owned),
    };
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

export function awardCoinsForProgress(dateKey, prayerCount) {
  try {
    const rewardState = JSON.parse(localStorage.getItem(REWARD_KEY) || "{}");
    const lastDate = rewardState.date;
    const lastCount = Number.isFinite(rewardState.count)
      ? rewardState.count
      : 0;

    const state = readState();

    if (lastDate !== dateKey) {
      localStorage.setItem(
        REWARD_KEY,
        JSON.stringify({ date: dateKey, count: prayerCount }),
      );
      return state;
    }

    if (prayerCount > lastCount) {
      const delta = prayerCount - lastCount;
      state.wallet += delta * 10;
      writeState(state);
      localStorage.setItem(
        REWARD_KEY,
        JSON.stringify({ date: dateKey, count: prayerCount }),
      );
    }

    return state;
  } catch {
    return readState();
  }
}
