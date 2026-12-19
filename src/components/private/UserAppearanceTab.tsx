import { apiFetch } from '../../utils/apiClient';
import React, { useMemo, useState } from 'react';
import { User } from '../../types';
import {
  Monitor, Moon, Sun, Check, AlertCircle, RotateCcw, Undo2, Contrast,
} from 'lucide-react';
import {
  APPEARANCE_DEFAULTS, AppearancePrefs, COLOR_PRESETS, DENSITIES, FONTS,
  FONT_SIZE_MAX, FONT_SIZE_MIN, FONT_SIZE_STEP, RADII, THEME_MODES,
  appearanceEquals, fontOf, normalizeAppearance, previewStyle,
} from './appearanceModel';

interface UserAppearanceTabProps {
  user: User;
}

const MODE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  light: Sun, dark: Moon, system: Monitor,
};

const optionClass = (active: boolean) =>
  `min-h-11 rounded-xl border-2 p-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
    active ? 'border-blue-600 bg-blue-50/60' : 'border-slate-200 hover:border-blue-300'
  }`;

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <fieldset>
    <legend className="mb-3 text-sm font-semibold text-slate-700">{title}</legend>
    {children}
  </fieldset>
);

export const UserAppearanceTab: React.FC<UserAppearanceTabProps> = ({ user }) => {
  const saved = useMemo(() => normalizeAppearance(user.preferences as any), [user.preferences]);
  const [prefs, setPrefs] = useState<AppearancePrefs>(saved);
  const [baseline, setBaseline] = useState<AppearancePrefs>(saved);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const systemDark = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

  const dirty = !appearanceEquals(prefs, baseline);
  const preview = previewStyle(prefs, systemDark);

  const update = <K extends keyof AppearancePrefs>(key: K, value: AppearancePrefs[K]) => {
    setPrefs(prev => ({ ...prev, [key]: value }));
    setStatus(null);
  };

  const handleSave = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const token = localStorage.getItem('tatovacesta_auth_token');
      const res = await apiFetch('/api/users/me/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(prefs),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Uložení vzhledu se nezdařilo.');
      }
      setBaseline(prefs);
      setStatus({ kind: 'ok', text: 'Nastavení vzhledu bylo uloženo a platí pro váš účet.' });
      window.dispatchEvent(new CustomEvent('user-preferences-updated', { detail: prefs }));
    } catch (e: any) {
      setStatus({ kind: 'error', text: e.message || 'Chyba při komunikaci se serverem.' });
    } finally {
      setLoading(false);
    }
  };

  const stepFont = (dir: 1 | -1) =>
    update('fontSize', Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, prefs.fontSize + dir * FONT_SIZE_STEP)));

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-800">
          <Monitor className="h-5 w-5 text-blue-600" aria-hidden />
          Osobní vzhled portálu
        </h3>
        <p className="mb-6 text-sm text-slate-600">
          Nastavení platí jen pro váš účet. Změny uvidíte v náhledu hned, na portál se použijí po uložení.
        </p>

        {status && (
          <div
            role={status.kind === 'error' ? 'alert' : 'status'}
            className={`mb-6 flex items-center gap-2 rounded-xl border p-4 text-sm ${
              status.kind === 'ok'
                ? 'border-green-200 bg-green-50 text-green-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {status.kind === 'ok' ? <Check className="h-5 w-5 shrink-0" aria-hidden /> : <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />}
            {status.text}
          </div>
        )}

        <div className="space-y-8">
          <Section title="Barevný režim">
            <div className="grid grid-cols-3 gap-3">
              {THEME_MODES.map(mode => {
                const Icon = MODE_ICONS[mode.id];
                const active = prefs.themeMode === mode.id;
                return (
                  <button key={mode.id} type="button" aria-pressed={active}
                    onClick={() => update('themeMode', mode.id)} className={optionClass(active)}>
                    <Icon className="mb-2 h-6 w-6 text-slate-700" aria-hidden />
                    <span className="block text-sm font-semibold text-slate-800">{mode.label}</span>
                    <span className="mt-0.5 hidden text-xs text-slate-500 sm:block">{mode.hint}</span>
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Barevné téma">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {COLOR_PRESETS.map(preset => {
                const active = prefs.colorPreset === preset.id;
                return (
                  <button key={preset.id} type="button" aria-pressed={active}
                    onClick={() => update('colorPreset', preset.id)} className={optionClass(active)}>
                    <span className="mb-2 flex items-center gap-2">
                      <span className="h-8 w-8 shrink-0 rounded-full border border-slate-300 shadow-sm"
                        style={{ backgroundColor: preset.primary }} aria-hidden />
                      <span className="h-8 w-8 shrink-0 rounded-full border border-slate-300"
                        style={{ backgroundColor: preset.bg }} aria-hidden />
                      {active && <Check className="h-5 w-5 text-blue-700" aria-hidden />}
                    </span>
                    <span className="block text-sm font-semibold leading-tight text-slate-800">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </Section>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <Section title="Písmo">
              <div className="space-y-2">
                {FONTS.map(font => {
                  const active = prefs.fontFamily === font.id;
                  return (
                    <button key={font.id} type="button" aria-pressed={active}
                      onClick={() => update('fontFamily', font.id)}
                      className={`${optionClass(active)} flex w-full items-center justify-between gap-2`}>
                      <span>
                        <span className="block text-base text-slate-800" style={{ fontFamily: font.css }}>{font.name}</span>
                        <span className="block text-xs text-slate-500">{font.hint} · áčďéěíňóřšťúůýž</span>
                      </span>
                      {active && <Check className="h-5 w-5 shrink-0 text-blue-700" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </Section>

            <Section title="Velikost textu">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => stepFont(-1)} disabled={prefs.fontSize <= FONT_SIZE_MIN}
                    aria-label="Zmenšit text"
                    className="min-h-11 min-w-11 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 disabled:opacity-40">
                    A−
                  </button>
                  <input type="range" min={FONT_SIZE_MIN} max={FONT_SIZE_MAX} step={FONT_SIZE_STEP}
                    value={prefs.fontSize} aria-label="Velikost textu v procentech"
                    onChange={e => update('fontSize', parseInt(e.target.value, 10))}
                    className="min-h-11 flex-1 accent-blue-700" />
                  <button type="button" onClick={() => stepFont(1)} disabled={prefs.fontSize >= FONT_SIZE_MAX}
                    aria-label="Zvětšit text"
                    className="min-h-11 min-w-11 rounded-lg border border-slate-300 bg-white text-lg font-bold text-slate-700 disabled:opacity-40">
                    A+
                  </button>
                </div>
                <div className="mt-1 text-center text-sm font-semibold text-blue-700" aria-live="polite">
                  {prefs.fontSize} %{prefs.fontSize === 100 ? ' (výchozí)' : ''}
                </div>
              </div>
            </Section>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <Section title="Hustota zobrazení">
              <div className="grid grid-cols-3 gap-3">
                {DENSITIES.map(d => (
                  <button key={d.id} type="button" aria-pressed={prefs.density === d.id}
                    onClick={() => update('density', d.id)} className={optionClass(prefs.density === d.id)}>
                    <span className="block text-sm font-semibold text-slate-800">{d.label}</span>
                    <span className="mt-0.5 hidden text-xs text-slate-500 sm:block">{d.hint}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Zaoblení rohů">
              <div className="grid grid-cols-3 gap-3">
                {RADII.map(r => (
                  <button key={r.id} type="button" aria-pressed={prefs.borderRadius === r.id}
                    onClick={() => update('borderRadius', r.id)} className={optionClass(prefs.borderRadius === r.id)}>
                    <span className="mb-2 block h-6 w-10 border-2 border-slate-400" aria-hidden
                      style={{ borderRadius: r.id === 'sharp' ? '2px' : r.id === 'round' ? '12px' : '6px' }} />
                    <span className="block text-sm font-semibold text-slate-800">{r.label}</span>
                  </button>
                ))}
              </div>
            </Section>
          </div>

          <Section title="Přístupnost">
            <button type="button" aria-pressed={prefs.highContrast}
              onClick={() => update('highContrast', !prefs.highContrast)}
              className={`${optionClass(prefs.highContrast)} flex w-full items-center justify-between gap-3 sm:w-auto`}>
              <span className="flex items-center gap-3">
                <Contrast className="h-6 w-6 text-slate-700" aria-hidden />
                <span>
                  <span className="block text-sm font-semibold text-slate-800">Vysoký kontrast textu</span>
                  <span className="block text-xs text-slate-500">Tmavší text a výraznější ohraničení</span>
                </span>
              </span>
              <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${prefs.highContrast ? 'bg-blue-700' : 'bg-slate-300'}`} aria-hidden>
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${prefs.highContrast ? 'left-6' : 'left-1'}`} />
              </span>
            </button>
          </Section>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
            <button type="button" onClick={handleSave} disabled={loading || !dirty}
              className="min-h-11 rounded-xl bg-blue-700 px-6 py-3 font-bold text-white shadow-md transition-all hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? 'Ukládám…' : 'Uložit nastavení'}
            </button>
            <button type="button" disabled={!dirty || loading}
              onClick={() => { setPrefs(baseline); setStatus(null); }}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">
              <Undo2 className="h-4 w-4" aria-hidden /> Zrušit změny
            </button>
            <button type="button" disabled={loading || appearanceEquals(prefs, APPEARANCE_DEFAULTS)}
              onClick={() => { setPrefs({ ...APPEARANCE_DEFAULTS }); setStatus(null); }}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">
              <RotateCcw className="h-4 w-4" aria-hidden /> Obnovit výchozí
            </button>
            {dirty && <span className="text-sm font-medium text-amber-700" aria-live="polite">Neuložené změny</span>}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border p-5 shadow-sm sm:p-8"
        style={{ backgroundColor: preview.surface, borderColor: preview.border, fontFamily: preview.fontFamily, fontSize: preview.fontSize }}>
        <h4 className="mb-4 text-sm font-bold uppercase tracking-wider" style={{ color: preview.muted }}>
          Živý náhled{preview.dark ? ' · tmavý režim' : ''}{preview.contrast ? ' · vysoký kontrast' : ''}
        </h4>
        <div className="border shadow-sm"
          style={{ backgroundColor: preview.card, borderColor: preview.border, borderRadius: preview.borderRadius, padding: preview.padding }}>
          <h2 className="mb-3 text-2xl font-bold" style={{ color: preview.text }}>
            Příliš žluťoučký kůň úpěl ďábelské ódy
          </h2>
          <p className="leading-relaxed" style={{ color: preview.muted, marginBottom: preview.gap }}>
            Ukázkový text ve zvoleném písmu {fontOf(prefs).name} o velikosti {prefs.fontSize} %.
            Diakritika á, č, ď, é, ě, í, ň, ó, ř, š, ť, ú, ů, ý, ž se vykresluje plynule.
          </p>
          <div className="flex flex-wrap" style={{ gap: preview.gap }}>
            <span className="px-5 py-2.5 font-semibold text-white shadow-sm"
              style={{ backgroundColor: preview.primary, borderRadius: preview.borderRadius }}>
              Ukázkové tlačítko
            </span>
            <span className="border px-5 py-2.5 font-semibold"
              style={{ color: preview.text, borderColor: preview.border, borderRadius: preview.borderRadius }}>
              Vedlejší akce
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
