import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import JeopardyBoard from "@/components/board/JeopardyBoard";

export const metadata: Metadata = { title: "Board" };

export default async function PlayPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const { data: board } = await supabase.rpc("board", { p_session_id: sessionId });

  if (!board) notFound();

  return <JeopardyBoard initialBoard={board} />;
}
