"use client";

import { useState, useCallback, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icon";
import { Button } from "./button";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "primary";
  children?: ReactNode;
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  variant = "danger",
  children,
  onConfirm,
  loading = false,
}: ConfirmDialogProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  const handleConfirm = useCallback(async () => {
    setIsConfirming(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setIsConfirming(false);
    }
  }, [onConfirm, onOpenChange]);

  if (!open) return null;

  const variantColors = {
    danger: "var(--color-danger)",
    warning: "var(--color-warning)",
    primary: "var(--color-brand)",
  };

  const color = variantColors[variant];
  const bgColor = `color-mix(in oklab, ${color} 15%, transparent)`;
  const textColor = variant === "warning" ? "var(--color-warning)" : "white";

  return createPortal(
    <div className="confirm-overlay" onClick={() => !loading && onOpenChange(false)} aria-hidden="true">
      <div
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        onClick={(e) => e.stopPropagation()}
      >
        <style jsx>{`
          .confirm-dialog {
            --dialog-color: ${color};
            --dialog-bg: ${bgColor};
            --dialog-text: ${textColor};
          }
        `}</style>
        <div className="confirm-header">
          <div className="confirm-icon" style={{ background: `color-mix(in oklab, ${color} 15%, transparent)`, color }}>
            <Icon name={variant === "danger" ? "eyeOff" : variant === "warning" ? "alerts" : "check"} size={20} />
          </div>
          <h2 id="confirm-title" className="confirm-title">{title}</h2>
        </div>
        {description && (
          <p id="confirm-description" className="confirm-description">{description}</p>
        )}
        {children && <div className="confirm-children">{children}</div>}
        <div className="confirm-actions">
          <Button
            variant="secondary"
            onClick={() => !loading && !isConfirming && onOpenChange(false)}
            disabled={loading || isConfirming}
            type="button"
          >
            {cancelText}
          </Button>
          <Button
            variant={variant === "danger" ? "primary" : variant}
            onClick={handleConfirm}
            disabled={loading || isConfirming}
            style={{ background: color, color: textColor }}
            type="button"
          >
            {isConfirming ? (
              <>
                <span className="btn-spinner" style={{ borderColor: "currentColor", borderRightColor: "transparent" }} />
                Procesando...
              </>
            ) : (
              confirmText
            )}
          </Button>
        </div>
      </div>
      <style jsx>{`
        .confirm-overlay {
          position: fixed;
          inset: 0;
          z-index: 200;
          background: rgb(4 14 9 / 0.55);
          backdrop-filter: blur(3px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem;
          animation: fadeIn 0.2s ease-out;
        }
        .confirm-dialog {
          width: min(100%, 28rem);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-lg);
          background: var(--color-raised);
          box-shadow: var(--shadow-float);
          padding: 1.5rem;
          animation: slideUp 0.25s ease-out;
          max-height: 90vh;
          overflow-y: auto;
        }
        .confirm-header {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
        }
        .confirm-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 2.5rem;
          height: 2.5rem;
          border-radius: 999px;
        }
        .confirm-title {
          margin: 0;
          font-size: 1.1rem;
          font-weight: 700;
          line-height: 1.3;
          color: var(--color-text);
        }
        .confirm-description {
          margin: 0.75rem 0 0;
          color: var(--color-muted);
          font-size: 0.9rem;
          line-height: 1.5;
        }
        .confirm-children {
          margin: 1rem 0 0;
          padding-block-start: 1rem;
          border-block-start: 1px solid var(--color-border);
        }
        .confirm-actions {
          display: flex;
          justify-content: flex-end;
          gap: 0.75rem;
          margin-block-start: 1.5rem;
          padding-inline-start: 3.25rem;
        }
        .confirm-actions .btn {
          min-width: 7.5rem;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(1rem); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .confirm-overlay, .confirm-dialog { animation: none; }
        }
      `}</style>
    </div>,
    document.body
  );
}

interface ConfirmState {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "primary";
  children?: ReactNode;
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
}

// Hook for easier usage
export function useConfirmDialog() {
  const [state, setState] = useState<ConfirmState | null>(null);

  const confirm = useCallback(
    (options: Omit<ConfirmState, "open">) => {
      return new Promise<void>((resolve, reject) => {
        setState({
          open: true,
          ...options,
          onConfirm: async () => {
            try {
              await options.onConfirm();
              resolve();
            } catch (error) {
              reject(error);
            } finally {
              setState(null);
            }
          },
        });
      });
    },
    []
  );

  const close = useCallback(() => {
    setState(null);
  }, []);

  return {
    ConfirmDialog: state ? (
      <ConfirmDialog
        open={state.open}
        onOpenChange={(open) => !open && close()}
        title={state.title}
        description={state.description}
        confirmText={state.confirmText}
        cancelText={state.cancelText}
        variant={state.variant}
        onConfirm={state.onConfirm}
        loading={state.loading}
      >
        {state.children}
      </ConfirmDialog>
    ) : null,
    confirm,
    close,
  };
}