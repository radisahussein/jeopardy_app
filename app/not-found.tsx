import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import Wordmark from "@/components/Wordmark";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      {/* These pages render outside the admin shell, so they carry the name themselves. */}
      <div className="mb-6">
        <Wordmark />
      </div>
      <h1 className="font-russo text-title text-fg uppercase">Page not found</h1>
      <p className="text-base text-fg-2">This link is out of date, or the game it pointed to was deleted.</p>
      <Link href="/admin/dashboard" className={`${buttonVariants()} mt-4`}>
        Go to your games
      </Link>
    </div>
  );
}
