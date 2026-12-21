import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Pages set their own width: the dashboard and results are centred, the editor uses the full screen.
  return (
    <>
      <AdminNav userEmail={user.email ?? ""} />
      <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </>
  );
}
