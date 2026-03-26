const SHOP_KEY = "mascot-shop-state";
const REWARD_KEY = "mascot-shop-reward";

const CATALOG = [
  // Kofie/Headwear
  {
    id: "none-kofie",
    name: "No Headwear",
    slot: "kofie",
    price: 0,
    icon: "",
    asset: "",
  },
  {
    id: "kufiya-white",
    name: "White Kufiya",
    slot: "kofie",
    price: 100,
    icon: "/assets/shop/Gemini_Generated_Image_25kfdk25kfdk25kf.svg",
    asset: "/assets/shop/Gemini_Generated_Image_25kfdk25kfdk25kf.svg",
  },
  {
    id: "kufiya-black",
    name: "Black Kufiya",
    slot: "kofie",
    price: 100,
    icon: "/assets/shop/Gemini_Generated_Image_938xzs938xzs938x.svg",
    asset: "/assets/shop/Gemini_Generated_Image_938xzs938xzs938x.svg",
  },
  {
    id: "kufiya-special",
    name: "Special Kufiya",
    slot: "kofie",
    price: 200,
    icon: "/assets/shop/Gemini_Generated_Image_wfsiwdwfsiwdwfsi.svg",
    asset: "/assets/shop/Gemini_Generated_Image_wfsiwdwfsiwdwfsi.svg",
  },

  // Thobe/Clothing
  {
    id: "none-thobe",
    name: "No Clothing",
    slot: "thobe",
    price: 0,
    icon: "",
    asset: "",
  },
  {
    id: "thobe-white",
    name: "White Thobe",
    slot: "thobe",
    price: 250,
    icon: "/assets/shop/Gemini_Generated_Image_sxcbm5sxcbm5sxcb.svg",
    asset: "/assets/shop/Gemini_Generated_Image_sxcbm5sxcbm5sxcb.svg",
  },
  {
    id: "thobe-eid",
    name: "Eid Thobe",
    slot: "thobe",
    price: 500,
    icon: "/assets/shop/Gemini_Generated_Image_tp982ptp982ptp98.svg",
    asset: "/assets/shop/Gemini_Generated_Image_tp982ptp982ptp98.svg",
  },
];

function defaultState() {
  return {
    wallet: 160,
    owned: ["none-kofie", "none-thobe"],
    equipped: {
      kofie: "none-kofie",
      thobe: "none-thobe",
    },
  };
}

function readState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SHOP_KEY) || "null");
    if (!parsed) return defaultState();
    return {
      wallet: Number.isFinite(parsed.wallet) ? parsed.wallet : 160,
      owned: Array.isArray(parsed.owned)
        ? parsed.owned
        : ["none-kofie", "none-thobe"],
      equipped: parsed.equipped || { kofie: "none-kofie", thobe: "none-thobe" },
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

  state.equipped[item.slot] = itemId;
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
