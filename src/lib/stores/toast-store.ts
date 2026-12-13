import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'default';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
  dismissible?: boolean;
}

interface ToastState {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => string;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

let toastId = 0;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = `toast-${++toastId}-${Date.now()}`;
    const newToast: Toast = {
      ...toast,
      id,
      type: toast.type ?? 'default',
      duration: toast.duration ?? 5000,
      dismissible: toast.dismissible ?? true,
    };
    set((state) => ({ toasts: [...state.toasts, newToast] }));
    return id;
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clearToasts: () => set({ toasts: [] }),
}));

export function toast(options: Omit<Toast, 'id'>) {
  return useToastStore.getState().addToast(options);
}

toast.success = (title: string, description?: string) =>
  toast({ type: 'success', title, description });

toast.error = (title: string, description?: string) =>
  toast({ type: 'error', title, description });

toast.warning = (title: string, description?: string) =>
  toast({ type: 'warning', title, description });

toast.info = (title: string, description?: string) =>
  toast({ type: 'info', title, description });

toast.loading = (title: string, description?: string) =>
  toast({ type: 'default', title, description, duration: Infinity });

toast.promise = <T,>(
  promise: Promise<T>,
  messages: {
    loading: string;
    success: string | ((data: T) => string);
    error: string | ((error: Error) => string);
  }
) => {
  const id = toast.loading(messages.loading);
  promise.then(
    (data) => {
      useToastStore.getState().removeToast(id);
      const successMsg = typeof messages.success === 'function' ? messages.success(data) : messages.success;
      toast.success(successMsg);
    },
    (error: Error) => {
      useToastStore.getState().removeToast(id);
      const errorMsg = typeof messages.error === 'function' ? messages.error(error) : messages.error;
      toast.error(errorMsg);
    }
  );
  return promise;
};