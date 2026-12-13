"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";

export default function OnboardingPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    currency: "EUR", timezone: "Europe/Madrid", locale: "es", businessType: "retail",
  });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    if (error) setError("");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "No se pudieron guardar las preferencias");
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Paso final"
      title="Configura tu empresa"
      description="Estos valores se pueden cambiar después en Ajustes. Los usaremos para reportes y fechas."
      footer={<>¿Prefieres explorar primero? <Link href="/dashboard">Ir al panel</Link></>}
    >
      <form onSubmit={save} className="auth-form">
        <Field id="currency" label="Moneda" hint="Se usa en valoraciones y reportes." required>
          <Select id="currency" value={form.currency} onChange={(event) => update("currency", event.target.value)} required>
            <option value="EUR">EUR · Euro</option>
            <option value="USD">USD · Dólar estadounidense</option>
            <option value="GBP">GBP · Libra esterlina</option>
            <option value="MXN">MXN · Peso mexicano</option>
            <option value="COP">COP · Peso colombiano</option>
            <option value="ARS">ARS · Peso argentino</option>
            <option value="CLP">CLP · Peso chileno</option>
            <option value="PEN">PEN · Sol peruano</option>
          </Select>
        </Field>
        <Field id="timezone" label="Zona horaria" required>
          <Input id="timezone" required value={form.timezone} onChange={(event) => update("timezone", event.target.value)} />
        </Field>
        <Field id="locale" label="Idioma" required>
          <Select id="locale" value={form.locale} onChange={(event) => update("locale", event.target.value)}>
            <option value="es">Español</option>
            <option value="en">English</option>
          </Select>
        </Field>
        <Field id="businessType" label="Tipo de negocio" required>
          <Select id="businessType" value={form.businessType} onChange={(event) => update("businessType", event.target.value)} required>
            <option value="retail">Comercio minorista</option>
            <option value="wholesale">Mayorista</option>
            <option value="ecommerce">E-commerce</option>
            <option value="manufacturing">Fabricación</option>
            <option value="services">Servicios</option>
          </Select>
        </Field>

        {error && (
          <div className="alert" role="alert">
            <Icon name="alerts" size={16} />
            <span>{error}</span>
          </div>
        )}

        {done && (
          <p role="status" className="alert" style={{ borderColor: "var(--color-success)", color: "var(--color-success)", background: "color-mix(in oklab, var(--color-success) 9%, var(--color-raised))" }}>
            <Icon name="check" size={16} />
            <span>Preferencias guardadas. <Link href="/dashboard">Ir al panel</Link></span>
          </p>
        )}

        <Button type="submit" size="lg" className="btn-block" loading={busy}>
          {busy ? "Guardando…" : "Guardar y continuar"}
          {!busy && <Icon name="arrowRight" size={17} />}
        </Button>
      </form>
    </AuthShell>
  );
}
