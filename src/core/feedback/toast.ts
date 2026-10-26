// Toast queue (DESIGN_RULES §7): brief, non-blocking results only. Toasts are
// queued, never stacked — the host shows one at a time for `TIMING.TOAST_MS`.
// Framework-free so services and utilities at an effect boundary can enqueue
// without importing React; `ToastHost` renders the head of the queue.
//
// Never put patient or medical details in a toast.

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  message?: string;
}

type Listener = (queue: readonly Toast[]) => void;

/** Oldest entries are dropped past this, so a failure storm cannot grow memory. */
const MAX_QUEUED = 5;

let queue: readonly Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

const emit = (): void => {
  listeners.forEach((listener) => listener(queue));
};

export const showToast = (toast: Omit<Toast, 'id'>): number => {
  const id = nextId++;
  // Drop an identical toast already waiting, so repeated failures read once.
  const deduped = queue.filter((item) => !(item.title === toast.title && item.message === toast.message));
  queue = [...deduped, { ...toast, id }].slice(-MAX_QUEUED);
  emit();
  return id;
};

export const dismissToast = (id: number): void => {
  queue = queue.filter((item) => item.id !== id);
  emit();
};

export const subscribeToToasts = (listener: Listener): (() => void) => {
  listeners.add(listener);
  listener(queue);
  return () => {
    listeners.delete(listener);
  };
};

export const clearToasts = (): void => {
  queue = [];
  emit();
};
