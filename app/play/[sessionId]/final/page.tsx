import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FinalLeaderboard from "@/components/leaderboard/FinalLeaderboard";
import { getBoard } from "../get-board";

type Props = { params: Promise<{ sessionId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const board = await getBoard((await params).sessionId);
  return { title: board ? `Final scores · ${board.title}` : "Board not available" };
}

export default async function FinalPage({ params }: Props) {
  const board = await getBoard((await params).sessionId);
  if (!board) notFound();

  const sorted = [...board.teams].sort((a, b) => b.score - a.score);
  return <FinalLeaderboard title={board.title} sessionTeams={sorted} />;
}
