"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function ProductRowActions({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/products/${id}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "No se pudo eliminar el producto");
      return;
    }
    dialogRef.current?.close();
    router.refresh();
  }

  return (
    <div className="actions">
      <Link href={`/products/${id}`}>Editar<span className="visually-hidden"> {name}</span></Link>
      <button type="button" onClick={() => dialogRef.current?.showModal()}>
        Eliminar<span className="visually-hidden"> {name}</span>
      </button>
      <dialog ref={dialogRef} aria-labelledby={`delete-title-${id}`}>
        <h2 id={`delete-title-${id}`}>¿Eliminar {name}?</h2>
        <p>Esta acción no se puede deshacer.</p>
        <div role="alert">{error}</div>
        <div className="actions">
          <button type="button" onClick={() => dialogRef.current?.close()}>Cancelar</button>
          <button type="button" disabled={busy} onClick={remove}>
            {busy ? "Eliminando…" : "Eliminar"}<span className="visually-hidden"> {name}</span>
          </button>
        </div>
      </dialog>
    </div>
  );
}
