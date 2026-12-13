import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { BarcodeScanner, BarcodeInput } from "@/components/barcode-scanner";
import { SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function ScanHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Herramientas</p>
        <h1>Escaneo de códigos</h1>
        <p className="text-muted">Escanea códigos de barras o QR para buscar productos rápidamente</p>
      </div>
    </header>
  );
}

async function ScannerSection() {
  "use client";

  const handleScan = async (code: string) => {
    // Search product by barcode
    try {
      const response = await fetch(`/api/products?barcode=${encodeURIComponent(code)}`);
      const data = await response.json();

      if (data.product) {
        // Redirect to product page or show details
        window.location.href = `/products/${data.product.id}`;
      } else {
        alert(`No se encontró ningún producto con el código: ${code}`);
      }
    } catch (error) {
      console.error("Error searching product:", error);
      alert("Error al buscar el producto");
    }
  };

  const handleManualSubmit = async (code: string) => {
    await handleScan(code);
  };

  return (
    <section className="stack">
      <div className="card">
        <h2>Escanear con cámara</h2>
        <BarcodeScanner onScan={handleScan} continuous={false} />
      </div>

      <div className="card">
        <h2>Buscar manualmente</h2>
        <p className="text-muted">Si no tienes cámara, escribe el código de barras o SKU</p>
        <BarcodeInput onSubmit={handleManualSubmit} placeholder="Código de barras, QR o SKU..." />
      </div>
    </section>
  );
}

export default async function ScanPage() {
  const session = await requireUser();
  if (!session) redirect("/login");

  return (
    <section className="stack">
      <ScanHeader />

      <Suspense fallback={<SkeletonText lines={3} />}>
        <ScannerSection />
      </Suspense>
    </section>
  );
}