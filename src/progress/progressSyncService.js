import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export async function syncDailyProgress(payload) {
  const {
    userId,
    dateKey,
    prayersCompleted,
    sunnahCompleted,
    points,
    completionRate,
  } = payload;

  if (!userId || !dateKey) return;

  const { error } = await supabase.from("daily_progress").upsert(
    {
      user_id: userId,
      date_key: dateKey,
      prayers_completed: prayersCompleted,
      sunnah_completed: sunnahCompleted,
      points,
      completion_rate: completionRate,
    },
    { onConflict: "user_id,date_key" },
  );

  if (error) {
    // Do not break UX when table/migration is not ready yet.
    console.warn("daily_progress sync skipped:", error.message);
  }
}
