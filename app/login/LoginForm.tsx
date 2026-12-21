"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MISMATCH = "That email and password don't match. Try again.";
const OFFLINE = "Couldn't reach the server. Check your connection and try again.";

async function signIn(email: string, password: string): Promise<string | null> {
  try {
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (!error) return null;
    if (isAuthRetryableFetchError(error)) return OFFLINE;
    if (error.code === "invalid_credentials") return MISMATCH;
    return error.message;
  } catch {
    return OFFLINE;
  }
}

export default function LoginForm() {
  const router = useRouter();
  const password = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    const problem = await signIn(String(form.get("email")), String(form.get("password")));
    if (!problem) {
      // Stay pending until the dashboard replaces this page.
      router.push("/admin/dashboard");
      router.refresh();
      return;
    }
    setError(problem);
    setPending(false);
    if (problem === MISMATCH && password.current) {
      password.current.value = "";
      password.current.focus();
    }
  }

  const invalid = error === MISMATCH || undefined;
  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          aria-invalid={invalid}
          aria-describedby={error ? "login-error" : undefined}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          ref={password}
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={invalid}
          aria-describedby={error ? "login-error" : undefined}
        />
      </div>
      <Button type="submit" size="touch" className="mt-2 w-full" disabled={pending} aria-busy={pending || undefined}>
        {pending && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p id="login-error" role="alert" className="text-sm font-medium text-incorrect empty:hidden">
        {error}
      </p>
    </form>
  );
}
