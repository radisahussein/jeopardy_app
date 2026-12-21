"use client";

import { useActionState } from "react";
import Script from "next/script";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { requestAccount, type RequestState } from "@/app/request-account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function RequestForm() {
  const [state, action, pending] = useActionState<RequestState, FormData>(requestAccount, { status: "idle" });

  if (state.status === "done") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border border-correct-fill bg-correct-tint p-4">
        <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-correct" />
        <p className="text-base text-fg">
          Thanks. Your request is in. You will get an email once your account is ready.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="req-name">Name</Label>
        <Input id="req-name" name="name" autoComplete="name" maxLength={100} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="req-email">Email</Label>
        <Input
          id="req-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          placeholder="you@example.com"
          required
        />
      </div>
      {/* Trap for bots that fill every field; hidden from people and from screen readers. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {SITE_KEY && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
          <div className="cf-turnstile" data-sitekey={SITE_KEY} data-theme="dark" />
        </>
      )}
      <Button type="submit" size="touch" className="w-full" disabled={pending} aria-busy={pending || undefined}>
        {pending && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
        {pending ? "Sending…" : "Request an account"}
      </Button>
      <p role="alert" className="text-sm font-medium text-incorrect empty:hidden">
        {state.status === "error" ? state.message : null}
      </p>
    </form>
  );
}
