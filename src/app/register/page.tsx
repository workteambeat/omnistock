import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Primer paso"
      title="Crea tu empresa"
      description="Configura tu espacio de inventario. Podrás ajustar moneda, idioma y operación después."
      footer={<>¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link></>}
    >
      <RegisterForm />
    </AuthShell>
  );
}
