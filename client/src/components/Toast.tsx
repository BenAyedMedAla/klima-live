import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(duration = 2200) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const show = useCallback(
    (msg: string) => {
      clearTimeout(timer.current);
      setMessage(msg);
      timer.current = setTimeout(() => setMessage(null), duration);
    },
    [duration]
  );
  useEffect(() => () => clearTimeout(timer.current), []);
  return { message, show };
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50">
      {message && (
        <div className="absolute left-1/2 w-max max-w-[90vw] animate-pop rounded-full bg-klima-navy px-5 py-3 text-sm font-semibold text-klima-white shadow-soft">
          {message}
        </div>
      )}
    </div>
  );
}
