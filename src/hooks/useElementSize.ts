import { useEffect, useRef, useState } from 'react';

interface Size {
  width: number;
  height: number;
}

/** Observa el tamaño renderizado de un elemento (ResizeObserver). */
export const useElementSize = <T extends HTMLElement>() => {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const update = (): void => {
      const rect = element.getBoundingClientRect();
      setSize((previous) => {
        const next = { width: Math.round(rect.width), height: Math.round(rect.height) };
        return previous.width === next.width && previous.height === next.height ? previous : next;
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, size };
};
