import { ArrowRight, Layers, MapPin, X } from 'lucide-react';
import type { Zone } from '../data/pharmacyData';

interface ZonesModalProps {
  isOpen: boolean;
  zones: Zone[];
  countsByZone: Record<string, number>;
  onClose: () => void;
  onJumpToZone: (zoneId: string) => void;
}

export function ZonesModal({
  isOpen,
  zones,
  countsByZone,
  onClose,
  onJumpToZone,
}: ZonesModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Plan des zones de l’officine"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-6"
    >
      <button
        type="button"
        aria-label="Fermer le plan des zones"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#131C2B] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
              Plan des zones de l’officine
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {zones.length} zones actives · Règles de classement et repères physiques
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre Plan des zones"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Zones list */}
        <div className="grid grid-cols-1 gap-4 overflow-y-auto p-5 md:grid-cols-2">
          {zones.map((zone) => {
            const count = countsByZone[zone.id] ?? 0;

            return (
              <div
                key={zone.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div
                  className="flex items-center justify-between gap-2 px-4 py-2.5"
                  style={{ backgroundColor: zone.couleur, color: zone.couleurTexte }}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <h3 className="text-sm font-extrabold">{zone.nom}</h3>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums opacity-90">
                    {count} réf.
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {zone.regleClassement}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {zone.descriptionPhysique}
                    </p>

                    <div className="pt-1">
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Étagères / tiroirs</span>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        {zone.etageres.map((shelf) => (
                          <li key={shelf} className="leading-snug">
                            • {shelf}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onJumpToZone(zone.id)}
                    className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.99] dark:border-slate-700 dark:bg-[#131C2B] dark:text-white dark:hover:bg-slate-800"
                  >
                    <span>Filtrer cette zone</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
