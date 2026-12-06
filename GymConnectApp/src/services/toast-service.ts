
export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

let currentToast: ToastMessage | null = null;
let nextId = 0;

let timeout: ReturnType<typeof setTimeout> | undefined;

const listeners = new Set<() => void>();

function publish() {
  listeners.forEach(listener => listener());
}

export function getToastSnapshot() {
  return currentToast;
}

export function subscribeToast(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function hideToast() {
  if (timeout) {
    clearTimeout(timeout);
    timeout = undefined;
  }

  currentToast = null;
  publish();
}

export function showToast(
  message: string,
  type: ToastType = 'success',
  duration = 3500
) {
  if (timeout) {
    clearTimeout(timeout);
  }

  currentToast = {
    id: ++nextId,
    message,
    type,
  };

  publish();

  timeout = setTimeout(hideToast, duration);
}
