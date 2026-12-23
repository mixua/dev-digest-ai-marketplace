import { useSyncExternalStore } from 'react';

let message = '';
let pending: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function announce(text: string): void {
  message = '';
  listeners.forEach((l) => l());
  clearTimeout(pending);
  // set on a later tick so identical repeats are re-announced
  pending = setTimeout(() => {
    message = text;
    listeners.forEach((l) => l());
  }, 50);
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
};

export function LiveRegion() {
  const text = useSyncExternalStore(subscribe, () => message);
  return <div className="visually-hidden" role="status" aria-live="polite">{text}</div>;
}
