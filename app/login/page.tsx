import type { Metadata } from "next";
import Wordmark from "@/components/Wordmark";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <h1>
            <Wordmark size="lg" />
          </h1>
          <p className="text-base text-fg-2">Sign in to build and run your games.</p>
        </div>
        <div className="rounded-lg border border-line bg-ink-850 p-4 sm:p-5">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
