import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JeopardyBoard from "@/components/board/JeopardyBoard";
import { getBoard } from "./get-board";

type Props = { params: Promise<{ sessionId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const board = await getBoard((await params).sessionId);
  return { title: board ? `Board · ${board.title}` : "Board not available" };
}

export default async function PlayPage({ params }: Props) {
  const board = await getBoard((await params).sessionId);
  if (!board) notFound();
  return <JeopardyBoard initialBoard={board} />;
}
