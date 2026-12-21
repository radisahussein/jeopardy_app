import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// The page and its title both read the board. board() is a POST, which Next.js does not deduplicate, so
// cache() keeps it to one read per request.
export const getBoard = cache(async (sessionId: string) => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("board", { p_session_id: sessionId });
  return data;
});
