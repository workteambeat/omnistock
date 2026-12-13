"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionButton } from "./trading-forms";

export type CountLineView = {
  id: string;
  label: string;
  expected: string;
  counted: string;
};

export function CountSessionForm({ warehouses }: { warehouses: { id: string; name: string }[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/counts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ warehouseId: String(data.get("warehouseId") ?? "") }),
    });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(body.error ?? "No se pudo abrir la sesión");
      return;
    }
    event.currentTarget.reset();
    router.refresh();
  }

  return (
    <form className="card" onSubmit={submit} aria-labelledby="count-form-title">
      <h2 id="count-form-title">Nueva sesión de conteo</h2>
      <div role="alert">{error}</div>
      <div className="field">
        <label htmlFor="count-warehouse">Almacén</label>
        <select id="count-warehouse" name="warehouseId" required defaultValue="">
          <option value="">Selecciona un almacén</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
          ))}
        </select>
      </div>
      <div className="actions">
        <button type="submit" className="touch-target" disabled={busy}>{busy ? "Abriendo…" : "Abrir conteo"}</button>
      </div>
    </form>
  );
}

export function CountLines({ sessionId, lines }: { sessionId: string; lines: CountLineView[] }) {
  const [values, setValues] = useState<Record<string, string>>(
    () => Object.fromEntries(lines.map((line) => [line.id, line.counted])),
  );
  const [states, setStates] = useState<Record<string, string>>({});

  async function save(lineId: string) {
    setStates((current) => ({ ...current, [lineId]: "Guardando…" }));
    const response = await fetch(`/api/counts/${sessionId}/lines/${lineId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ counted: Number(values[lineId]) }),
    });
    setStates((current) => ({ ...current, [lineId]: response.ok ? "Guardado" : "Error" }));
  }

  return (
    <div className="stack">
      <ul className="count-lines">
        {lines.map((line) => (
          <li key={line.id} className="card">
            <label htmlFor={`count-${line.id}`}>{line.label} · esperado {line.expected}</label>
            <div className="actions">
              <input
                id={`count-${line.id}`}
                className="touch-target"
                type="number"
                min="0"
                step="0.0001"
                value={values[line.id]}
                onChange={(event) => setValues((current) => ({ ...current, [line.id]: event.target.value }))}
              />
              <button type="button" className="touch-target" onClick={() => save(line.id)}>Guardar</button>
              <small role="status">{states[line.id]}</small>
            </div>
          </li>
        ))}
      </ul>
      <ActionButton endpoint={`/api/counts/${sessionId}/approve`} label="Aprobar y ajustar" />
    </div>
  );
}
