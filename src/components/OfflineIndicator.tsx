import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 z-30 flex max-w-[calc(100vw-6.5rem)] items-center gap-2 rounded-xl border border-amber-300/90 bg-amber-50/95 px-3 py-2 text-xs font-semibold text-amber-950 shadow-sm backdrop-blur-sm dark:border-amber-800/80 dark:bg-amber-950/95 dark:text-amber-100"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
      <span className="truncate">Hors ligne — mode local actif</span>
    </div>
  );
}
