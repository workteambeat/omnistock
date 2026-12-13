import { requireUser } from "@/lib/auth/require-user";
import { redirect } from "next/navigation";
import { AdminJobsClient } from "./AdminJobsClient";

export default async function AdminJobsPage() {
  const session = await requireUser();
  if (!session) {
    redirect("/login");
  }

  if (!["owner", "admin"].includes(session.user.role)) {
    return (
      <section className="stack">
        <div className="card text-center py-12">
          <div className="text-6xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold">Acceso denegado</h3>
          <p className="text-muted-foreground mt-2">Solo administradores pueden acceder al panel de colas.</p>
        </div>
      </section>
    );
  }

  return <AdminJobsClient session={session} />;
}