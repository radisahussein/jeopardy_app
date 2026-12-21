"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const EMPTY = "Give your game a name.";
const FAILED = "Couldn't create the game. Try again.";

/** Creates the game with its first round and returns its id, or null when either insert fails. */
async function createGame(title: string): Promise<string | null> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: game } = await supabase
      .from("games")
      .insert({ admin_id: user.id, title, wrong_answer_penalty: true, final_jeopardy_enabled: false })
      .select("id")
      .single();
    if (!game) return null;
    const { error } = await supabase.from("rounds").insert({ game_id: game.id, name: "Round 1", order: 0 });
    if (error) {
      // Without this, trying again would leave a second game with no rounds on the dashboard.
      await supabase.from("games").delete().eq("id", game.id);
      return null;
    }
    return game.id;
  } catch {
    return null;
  }
}

export default function NewGameForm() {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = String(new FormData(e.currentTarget).get("title")).trim();
    if (!title) {
      setError(EMPTY);
      field.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    const id = await createGame(title);
    if (id) {
      // The editor opening is the confirmation; stay pending until it does.
      router.push(`/admin/games/${id}`);
      return;
    }
    setError(FAILED);
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Game name</Label>
        <Input
          ref={field}
          id="title"
          name="title"
          placeholder="Office trivia night"
          autoComplete="off"
          autoFocus
          aria-required
          aria-invalid={error === EMPTY || undefined}
          aria-describedby="title-hint title-error"
        />
        <p id="title-hint" className="text-sm text-fg-3">
          You can add rounds, categories and teams next.
        </p>
        <p id="title-error" role="alert" className="text-sm font-medium text-incorrect empty:hidden">
          {error}
        </p>
      </div>
      <div className="flex gap-3">
        <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
          {pending && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
          {pending ? "Creating…" : "Create game"}
        </Button>
        <Link href="/admin/dashboard" className={buttonVariants({ variant: "secondary" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
