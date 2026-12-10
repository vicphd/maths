import React, { useState } from 'react';
import { Moon, RotateCcw, Settings, Sun, Monitor, Trash2, Check } from 'lucide-react';
import { AppSettings, ThemeMode } from '../types/maths';
import { DEFAULT_CATALOGUE_URL } from '../services/storage';
import { BottomDrawer } from './BottomDrawer';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onClearCache: () => Promise<void>;
  onResetProgress: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  settings,
  onSaveSettings,
  onClearCache,
  onResetProgress,
}) => {
  const [urlInput, setUrlInput] = useState(settings.catalogueUrl);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveUrl = () => {
    onSaveSettings({
      ...settings,
      catalogueUrl: urlInput.trim() || DEFAULT_CATALOGUE_URL,
    });
    onClose();
  };

  const handleThemeChange = (theme: ThemeMode) => {
    onSaveSettings({ ...settings, theme });
  };

  const handleClearCache = async () => {
    await onClearCache();
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 2500);
  };

  return (
    <BottomDrawer
      open={open}
      onClose={onClose}
      title="Paramètres"
      icon={<Settings className="w-5 h-5 text-indigo-500" />}
    >
      <div className="space-y-6">
        {/* Theme selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
            Apparence
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: 'auto', label: 'Auto', icon: Monitor },
                { value: 'light', label: 'Clair', icon: Sun },
                { value: 'dark', label: 'Sombre', icon: Moon },
              ] as const
            ).map(({ value, label, icon: Icon }) => {
              const active = settings.theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleThemeChange(value)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium border transition active:scale-95 ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Remote catalogue URL */}
        <div>
          <label
            htmlFor="catalogue-url"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
          >
            URL du catalogue distant (JSON)
          </label>
          <input
            id="catalogue-url"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={DEFAULT_CATALOGUE_URL}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Ex. un lien GitHub Raw vers votre fichier <code>catalogue.json</code>. Laissez{' '}
            <code>{DEFAULT_CATALOGUE_URL}</code> pour les sujets intégrés.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleSaveUrl}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm active:scale-98 transition"
            >
              Enregistrer l'URL
            </button>
            <button
              type="button"
              onClick={() => setUrlInput(DEFAULT_CATALOGUE_URL)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
              title="Revenir à l'URL locale par défaut"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cache & Progress management */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Données hors-ligne & Progression
          </label>

          <button
            type="button"
            onClick={handleClearCache}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium active:scale-98 transition"
          >
            {cacheCleared ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span>Cache JSON vidé</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 text-slate-500" />
                <span>Vider le cache hors-ligne des sujets</span>
              </>
            )}
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 px-4 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-sm font-medium active:scale-98 transition"
            >
              Réinitialiser ma progression
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 text-white text-sm font-medium active:scale-95 transition"
              >
                Confirmer la remise à zéro
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
              >
                Annuler
              </button>
            </div>
          )}
        </div>
      </div>
    </BottomDrawer>
  );
};
