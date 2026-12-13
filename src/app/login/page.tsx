import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";
import { getSessionUser } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <AuthShell
      eyebrow="Acceso seguro"
      title="Iniciar sesión"
      description="Bienvenido de nuevo. Accede al centro de operaciones de tu empresa."
      footer={<>¿No tienes cuenta? <Link href="/register">Registra tu empresa</Link></>}
    >
      <LoginForm />
    </AuthShell>
  );
}
