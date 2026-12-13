"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Icon } from "./ui/icon";
import { Button } from "./ui/button";

interface BarcodeScannerProps {
  onScan: (code: string, format: string) => void;
  onError?: (error: string) => void;
  continuous?: boolean;
  className?: string;
}

export function BarcodeScanner({ onScan, onError, continuous = false, className }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scanning, setScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [lastScan, setLastScan] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    setScanning(false);
  }, []);

  const startScanning = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    scanIntervalRef.current = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = detectBarcode(imageData);

      if (code && code !== lastScan) {
        setLastScan(code);
        onScan(code, "unknown");

        if (!continuous) {
          stopCamera();
        }
      }
    }, 100); // Scan every 100ms
  }, [lastScan, continuous, onScan, stopCamera]);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment", // Use back camera on mobile
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setHasPermission(true);
        setScanning(true);
        startScanning();
      }
    } catch (error) {
      setHasPermission(false);
      onError?.(error instanceof Error ? error.message : "Error al acceder a la cámara");
    }
  }, [onError, startScanning]);

  // Simple barcode detection (placeholder - in production use a library like @zxing/library)
  function detectBarcode(imageData: ImageData): string | null {
    // This is a placeholder. In production, use a proper barcode detection library
    // like @zxing/library, jsQR, or QuaggaJS

    // For now, we'll just check if there's any dark pixels (simulating detection)
    const data = imageData.data;
    let darkPixels = 0;
    for (let i = 0; i < data.length; i += 4) {
      const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (brightness < 128) darkPixels++;
    }

    // If more than 10% dark pixels, assume barcode detected (placeholder)
    if (darkPixels / (data.length / 4) > 0.1) {
      return `SIMULATED-${Date.now()}`;
    }

    return null;
  }

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return (
    <div className={`barcode-scanner ${className ?? ""}`}>
      <div className="scanner-container">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={scanning ? "scanner-video active" : "scanner-video"}
        />
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {!scanning && (
          <div className="scanner-overlay">
            <Icon name="scan" size={48} />
            <p>Presiona &quot;Escanear&quot; para activar la cámara</p>
          </div>
        )}

        {scanning && (
          <div className="scanner-frame">
            <div className="scanner-corner top-left" />
            <div className="scanner-corner top-right" />
            <div className="scanner-corner bottom-left" />
            <div className="scanner-corner bottom-right" />
            <div className="scanner-line" />
          </div>
        )}
      </div>

      <div className="scanner-controls">
        {!scanning ? (
          <Button onClick={startCamera} variant="primary">
            <Icon name="scan" size={16} />
            Escanear código
          </Button>
        ) : (
          <Button onClick={stopCamera} variant="secondary">
            <Icon name="close" size={16} />
            Detener
          </Button>
        )}
      </div>

      {hasPermission === false && (
        <div className="scanner-error">
          <Icon name="alerts" size={16} />
          <p>No se pudo acceder a la cámara. Por favor, verifica los permisos.</p>
        </div>
      )}

      {lastScan && (
        <div className="scanner-result">
          <strong>Último código:</strong> {lastScan}
        </div>
      )}

      <style jsx>{`
        .barcode-scanner {
          display: grid;
          gap: 1rem;
        }
        .scanner-container {
          position: relative;
          width: 100%;
          aspect-ratio: 4/3;
          border-radius: var(--radius-md);
          overflow: hidden;
          background: var(--color-canvas);
        }
        .scanner-video {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: none;
        }
        .scanner-video.active {
          display: block;
        }
        .scanner-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          color: var(--color-muted);
          background: var(--color-canvas);
        }
        .scanner-frame {
          position: absolute;
          inset: 10%;
          pointer-events: none;
        }
        .scanner-corner {
          position: absolute;
          width: 2rem;
          height: 2rem;
          border: 3px solid var(--color-accent);
        }
        .scanner-corner.top-left {
          top: 0;
          left: 0;
          border-right: none;
          border-bottom: none;
        }
        .scanner-corner.top-right {
          top: 0;
          right: 0;
          border-left: none;
          border-bottom: none;
        }
        .scanner-corner.bottom-left {
          bottom: 0;
          left: 0;
          border-right: none;
          border-top: none;
        }
        .scanner-corner.bottom-right {
          bottom: 0;
          right: 0;
          border-left: none;
          border-top: none;
        }
        .scanner-line {
          position: absolute;
          left: 0;
          right: 0;
          height: 2px;
          background: var(--color-accent);
          box-shadow: 0 0 10px var(--color-accent);
          animation: scan 2s ease-in-out infinite;
        }
        @keyframes scan {
          0%, 100% { top: 0; }
          50% { top: calc(100% - 2px); }
        }
        .scanner-controls {
          display: flex;
          justify-content: center;
          gap: 1rem;
        }
        .scanner-error {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem;
          border-radius: var(--radius-sm);
          background: color-mix(in oklab, var(--color-danger) 10%, transparent);
          color: var(--color-danger);
          font-size: 0.85rem;
        }
        .scanner-result {
          padding: 0.75rem;
          border-radius: var(--radius-sm);
          background: color-mix(in oklab, var(--color-success) 10%, transparent);
          color: var(--color-success);
          font-size: 0.85rem;
          font-family: var(--font-mono);
        }
      `}</style>
    </div>
  );
}

// Manual barcode input fallback
export function BarcodeInput({ onSubmit, placeholder = "Escanea o escribe el código" }: { onSubmit: (code: string) => void; placeholder?: string }) {
  const [code, setCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) {
      onSubmit(code.trim());
      setCode("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="barcode-input">
      <input
        type="text"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder={placeholder}
        className="input"
        autoComplete="off"
      />
      <Button type="submit" variant="primary" disabled={!code.trim()}>
        Buscar
      </Button>
    </form>
  );
}