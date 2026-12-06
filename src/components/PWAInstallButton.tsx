import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          Application déjà installée en mode plein écran sur cet appareil.
        </p>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'card'
            ? 'inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white transition-transform hover:bg-[#065F46] active:scale-[0.98]'
            : 'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#047857] px-3 text-xs font-bold text-white whitespace-nowrap shrink-0 transition-transform hover:bg-[#065F46] active:scale-[0.98]'
        }
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Installer</span>
      </button>
    );
  }

  if (isIOS || variant === 'card') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'card'
              ? 'inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white'
              : 'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
          }
        >
          <Smartphone className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <span>{variant === 'card' ? 'Ajouter sur l’écran d’accueil' : 'Installer'}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Installer OfficineMap sur téléphone"
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <button
              type="button"
              aria-label="Fermer les instructions"
              onClick={() => setShowIOSGuide(false)}
              className="absolute inset-0 cursor-default"
            />
            <div className="relative z-10 w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-[#131C2B] sm:rounded-3xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">
                  Installer sur votre téléphone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                  <p className="font-bold text-slate-950 dark:text-white">
                    Sur iPhone / iPad (Safari) :
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 leading-relaxed">
                    <span>1. Touchez le bouton</span>
                    <Share className="inline h-4 w-4 text-[#047857]" aria-hidden="true" />
                    <span className="font-semibold">Partager</span> en bas de Safari.
                  </p>
                  <p className="mt-1">
                    2. Sélectionnez <span className="font-semibold">« Sur l’écran d’accueil »</span>.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                  <p className="font-bold text-slate-950 dark:text-white">
                    Sur Android (Chrome) :
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Ouvrez le menu ⋮ en haut à droite de Chrome puis touchez{' '}
                    <span className="font-semibold">« Ajouter à l’écran d’accueil »</span> ou{' '}
                    <span className="font-semibold">« Installer l’application »</span>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white dark:bg-white dark:text-slate-950"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
