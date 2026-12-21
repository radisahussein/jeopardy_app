import { getUser } from "@/lib/supabase/server";
import AdminNav from "@/components/admin/AdminNav";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();

  // Pages set their own width: the dashboard and results are centred, the editor uses the full screen.
  return (
    <>
      <AdminNav userEmail={user?.email ?? ""} />
      <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </>
  );
}
