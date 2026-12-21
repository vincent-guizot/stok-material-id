import { useState, useRef, useCallback, useEffect } from 'react';

export function useToast(defaultDuration = 4200) {
  const [toast, setToast] = useState({ show: false, type: 'success', message: '' });
  const timerRef = useRef(null);

  const clearToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast((prev) => (prev.show ? { ...prev, show: false } : prev));
  }, []);

  const showToast = useCallback(
    (type, message, duration = defaultDuration) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ show: true, type, message });
      timerRef.current = setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
        timerRef.current = null;
      }, duration);
    },
    [defaultDuration],
  );

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return { toast, showToast, clearToast };
}

export default useToast;
