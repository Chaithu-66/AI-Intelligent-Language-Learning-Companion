import { supabase } from "@/lib/supabase";

export async function recordActivity(route: string) {
  const { data: { user }, error: userError } =
    await supabase.auth.getUser();

  if (userError || !user) {
    return;
  }

  const today = new Date();
  const activityDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const { error } = await supabase
    .from("activity_log")
    .upsert(
      {
        user_id: user.id,
        activity_date: activityDate,
        route,
      },
      {
        onConflict: "user_id,activity_date,route",
      }
    );

  if (error) {
    console.error("Could not save activity:", error.message);
  }
}