import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth/require-user";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  if (!session) redirect("/login");
  return (
    <AppShell locale={session.organization.locale} userName={session.user.name}>
      {children}
    </AppShell>
  );
}
