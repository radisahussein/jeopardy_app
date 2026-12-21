import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import FinalLeaderboard from "@/components/leaderboard/FinalLeaderboard";

export const metadata: Metadata = { title: "Final scores" };

export default async function FinalPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const { data: board } = await supabase.rpc("board", { p_session_id: sessionId });

  if (!board) notFound();

  const sorted = [...board.teams].sort((a, b) => b.score - a.score);

  return <FinalLeaderboard title={board.title} sessionTeams={sorted} />;
}
