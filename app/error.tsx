"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import Wordmark from "@/components/Wordmark";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      {/* These pages render outside the admin shell, so they carry the name themselves. */}
      <div className="mb-6">
        <Wordmark />
      </div>
      <h1 className="font-russo text-title text-fg uppercase">Something went wrong</h1>
      <p className="text-base text-fg-2">This page didn&apos;t load. Try again, or go back to your games.</p>
      <div className="mt-4 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button onClick={() => unstable_retry()}>
          <RotateCcw aria-hidden />
          Try again
        </Button>
        <Link href="/admin/dashboard" className={buttonVariants({ variant: "secondary" })}>
          Go to your games
        </Link>
      </div>
    </div>
  );
}
