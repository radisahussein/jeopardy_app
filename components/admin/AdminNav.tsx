"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import Wordmark from "@/components/Wordmark";

export default function AdminNav({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const onGames = usePathname() === "/admin/dashboard";

  async function handleSignOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-line bg-ink-900">
      <div className="flex h-full items-center gap-4 px-4 sm:gap-6 sm:px-6 lg:px-8">
        <Link href="/admin/dashboard" className="rounded-sm">
          <Wordmark compact />
        </Link>
        <nav aria-label="Main">
          <Link
            href="/admin/dashboard"
            aria-current={onGames ? "page" : undefined}
            className="rounded-sm text-sm font-semibold text-fg-2 decoration-gold decoration-2 underline-offset-8 transition-colors duration-150 ease-out hover:text-fg aria-[current=page]:text-fg aria-[current=page]:underline"
          >
            Games
          </Link>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          <span className="hidden truncate text-xs text-fg-3 md:block">{userEmail}</span>
          <Button variant="ghost" onClick={handleSignOut}>
            <LogOut aria-hidden />
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
