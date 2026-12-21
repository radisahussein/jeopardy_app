import type { Metadata } from "next";
import PageHeader from "@/components/admin/PageHeader";
import NewGameForm from "./NewGameForm";

export const metadata: Metadata = { title: "New game" };

export default function NewGamePage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <PageHeader back={[{ href: "/admin/dashboard", label: "Games" }]} title="New game" />
      <NewGameForm />
    </div>
  );
}
