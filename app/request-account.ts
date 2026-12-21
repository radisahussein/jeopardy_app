"use server";

import { createClient } from "@/lib/supabase/server";

export type RequestState = { status: "idle" | "done" | "error"; message?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function passesBotCheck(token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // Without a secret (local development) only the hidden trap field guards the form.
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
    });
    const body = (await res.json()) as { success?: boolean };
    return body.success === true;
  } catch {
    return false;
  }
}

export async function requestAccount(_prev: RequestState, form: FormData): Promise<RequestState> {
  // A real visitor never sees this field; a bot that fills every input gets the same thanks and nothing is stored.
  if (String(form.get("website") ?? "") !== "") return { status: "done" };

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  if (!name || name.length > 100) return { status: "error", message: "Enter your name." };
  if (!EMAIL.test(email) || email.length > 254) return { status: "error", message: "Enter a valid email address." };

  if (!(await passesBotCheck(String(form.get("cf-turnstile-response") ?? "")))) {
    return { status: "error", message: "The bot check did not pass. Reload the page and try again." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("account_requests").insert({ name, email });
  // 23505: this address already asked. Say thanks again rather than reveal who has requested.
  if (error && error.code !== "23505") {
    return { status: "error", message: "Couldn't send your request. Try again in a moment." };
  }
  return { status: "done" };
}
