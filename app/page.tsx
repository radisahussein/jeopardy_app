import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import HomePage from "@/components/home/HomePage";

export const metadata: Metadata = {
  title: { absolute: "Jeopardy Host: run trivia night from your phone" },
  description: "Build a Jeopardy-style trivia game, run it from your phone and show the board on a TV.",
};

export default async function Home() {
  // Signed-in hosts go straight to their games; everyone else sees the showcase, which reads no game data.
  if (await getUser()) redirect("/admin/dashboard");
  return <HomePage />;
}
