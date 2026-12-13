import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { SkeletonText } from "@/components/ui/skeleton";
import { ApiDocsClient } from "./api-docs-client";

export const dynamic = "force-dynamic";

async function ApiDocsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Desarrollo</p>
        <h1>Documentación API</h1>
        <p className="text-muted">Especificación OpenAPI 3.0 de la API REST de OmniStock</p>
      </div>
    </header>
  );
}

async function ApiDocsContent() {
  return <ApiDocsClient />;
}

export default async function ApiDocsPage() {
  const session = await requireUser();
  if (!session) redirect("/login");

  return (
    <section className="stack">
      <ApiDocsHeader />

      <Suspense fallback={<SkeletonText lines={3} />}>
        <ApiDocsContent />
      </Suspense>
    </section>
  );
}