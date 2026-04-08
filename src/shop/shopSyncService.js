import { supabase } from "../supabaseClient.js";

function normalizeRemoteState(row) {
  return {
    wallet: Number.isFinite(row?.wallet) ? Math.max(0, row.wallet) : 0,
    owned: Array.isArray(row?.owned_items) ? row.owned_items : ["outfit-none"],
    equippedOutfit:
      typeof row?.equipped_outfit === "string"
        ? row.equipped_outfit
        : "outfit-none",
  };
}

export async function fetchShopState(userId) {
  if (!userId) return null;

  const { data, error } = await supabase
    .from("shop_state")
    .select("wallet, owned_items, equipped_outfit")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.warn("shop_state fetch skipped:", error.message);
    return null;
  }

  if (!data) return null;
  return normalizeRemoteState(data);
}

export async function upsertShopState(userId, state) {
  if (!userId || !state) return false;

  const payload = {
    user_id: userId,
    wallet: Number.isFinite(state.wallet) ? Math.max(0, state.wallet) : 0,
    owned_items: Array.isArray(state.owned) ? state.owned : ["outfit-none"],
    equipped_outfit:
      typeof state.equippedOutfit === "string"
        ? state.equippedOutfit
        : "outfit-none",
  };

  const { error } = await supabase
    .from("shop_state")
    .upsert(payload, { onConflict: "user_id" });

  if (error) {
    console.warn("shop_state sync skipped:", error.message);
    return false;
  }

  return true;
}
