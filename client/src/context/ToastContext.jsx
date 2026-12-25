import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl text-sm font-medium transition-all ${
              t.type === 'error'
                ? 'bg-[#19243A] border-[#EF4444]/40 text-[#F8FAFC]'
                : t.type === 'info'
                ? 'bg-[#19243A] border-[#06B6D4]/40 text-[#F8FAFC]'
                : 'bg-[#19243A] border-[#22C55E]/40 text-[#F8FAFC]'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
            ) : t.type === 'info' ? (
              <Info className="w-5 h-5 text-[#06B6D4] shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
            )}
            <span className="flex-1">{t.message}</span>
            <button onClick={() => removeToast(t.id)} className="text-[#94A3B8] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
