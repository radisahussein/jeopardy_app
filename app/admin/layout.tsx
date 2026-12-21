import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

// Only the sign-in check: the run panel takes the whole phone screen, and (console)/layout.tsx adds the
// navigation to every other admin page.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await getUser())) redirect("/login");
  return children;
}
