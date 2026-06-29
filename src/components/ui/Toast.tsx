import { create } from 'zustand';
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import { cn } from '../../lib/cn';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

interface ToastStore {
  messages: ToastMessage[];
  push: (toast: Omit<ToastMessage, 'id'>) => void;
  remove: (id: string) => void;
}

const useToastStore = create<ToastStore>((set) => ({
  messages: [],
  push: (toast) => {
    const id = crypto.randomUUID();
    set((state) => ({ messages: [...state.messages, { ...toast, id }].slice(-4) }));
    window.setTimeout(() => set((state) => ({ messages: state.messages.filter((item) => item.id !== id) })), 4500);
  },
  remove: (id) => set((state) => ({ messages: state.messages.filter((item) => item.id !== id) })),
}));

export const toast = {
  success: (title: string, description?: string) => useToastStore.getState().push({ type: 'success', title, description }),
  error: (title: string, description?: string) => useToastStore.getState().push({ type: 'error', title, description }),
  info: (title: string, description?: string) => useToastStore.getState().push({ type: 'info', title, description }),
  warning: (title: string, description?: string) => useToastStore.getState().push({ type: 'warning', title, description }),
};

const iconMap = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: TriangleAlert,
};

const toneMap: Record<ToastType, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100',
  error: 'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100',
  info: 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100',
  warning: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100',
};

export function ToastViewport() {
  const { messages, remove } = useToastStore();
  return (
    <div className="fixed right-4 top-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3">
      {messages.map((message) => {
        const Icon = iconMap[message.type];
        return (
          <div key={message.id} className={cn('animate-fade-in rounded-2xl border p-4 shadow-soft backdrop-blur', toneMap[message.type])}>
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 flex-none" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{message.title}</p>
                {message.description ? <p className="mt-1 text-sm opacity-80">{message.description}</p> : null}
              </div>
              <button className="rounded-full p-1 opacity-70 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10" onClick={() => remove(message.id)}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
