import { useCallback } from 'react';

// Lightweight implementation: dispatch a browser event that pages can listen to.
// This avoids adding global context plumbing while keeping the API the same.
export const useAppLayout = () => {
  const handleClearAll = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const ev = new CustomEvent('json-validator-clear-all');
      window.dispatchEvent(ev);
    } catch {
      // ignore: CustomEvent may not be supported in very old browsers
    }
  }, []);

  return { handleClearAll } as const;
};

