import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StockSettings } from "@/components/stock-settings";
import { requireUser } from "@/lib/auth/require-user";
import { getStockSettings } from "@/modules/organizations/settings";
import { SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function SettingsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Configuración</p>
        <h1>Ajustes</h1>
      </div>
    </header>
  );
}

async function SettingsContent({ orgId }: { orgId: string }) {
  const settings = await getStockSettings(orgId);

  return (
    <section className="card">
      <StockSettings initial={settings.allowNegativeStock} />
    </section>
  );
}

export default async function SettingsPage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  return (
    <section className="stack">
      <SettingsHeader />

      <Suspense fallback={<SkeletonText lines={3} />}>
        <SettingsContent orgId={orgId} />
      </Suspense>
    </section>
  );
}