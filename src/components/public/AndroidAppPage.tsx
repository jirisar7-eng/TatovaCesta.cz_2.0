import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
} from 'lucide-react';
import { SeoHead } from './SeoHead';
import {
  ANDROID_APP_ALIASES,
  ANDROID_APP_PATH,
  androidApp,
} from '../../config/androidApp';

interface AndroidAppPageProps {
  onNavigate?: (path: string) => void;
}

const detailRows: Array<[string, string]> = [
  ['Verze', `${androidApp.version} (versionCode ${androidApp.versionCode})`],
  ['Soubor', androidApp.fileName],
  ['Balíček', androidApp.packageName],
  ['Velikost', androidApp.sizeLabel],
  ['Datum vydání', androidApp.releasedAt],
  ['Požadavky', androidApp.minAndroid],
  ['Cílová verze Androidu', androidApp.targetAndroid],
  ['Podpis', androidApp.signature],
  ['Test na zařízení', androidApp.deviceTest],
];

// Veřejná stránka Android aplikace (/aplikace) — viditelná každému
// i bez přihlášení. Jedno téma: co APK umí, jak se instaluje a jak
// si uživatel ověří, že stahuje správný soubor.
export const AndroidAppPage: React.FC<AndroidAppPageProps> = ({ onNavigate }) => (
  <div className="py-10 max-w-3xl mx-auto px-4 sm:px-6 space-y-8 animate-in fade-in duration-500">
    <SeoHead
      title="Android aplikace Táta má právo — stažení APK"
      description="Informace o Android aplikaci Táta má právo 2.0.2: stažení APK, funkce, offline režim, instalace, oprávnění, omezení a ověření SHA-256."
      canonicalPath={ANDROID_APP_PATH}
    />

    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl space-y-5">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-100 font-bold text-sm">
        <Smartphone className="w-4 h-4" aria-hidden="true" />
        <span>Android aplikace · verze {androidApp.version}</span>
      </div>
      <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
        Táta má právo v mobilu
      </h1>
      <p className="text-base text-slate-200 leading-relaxed">{androidApp.summary}</p>
      <a
        href={androidApp.downloadUrl}
        className="min-h-[52px] px-6 py-3 bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 text-white font-black rounded-xl inline-flex items-center justify-center gap-2"
      >
        <Download className="w-5 h-5" aria-hidden="true" />
        <span>Stáhnout {androidApp.fileName}</span>
      </a>
      <p className="text-sm text-slate-300 leading-relaxed">
        {androidApp.sizeLabel} · {androidApp.minAndroid}. Aplikace zatím není
        v Google Play, instaluje se přímo ze souboru APK.
      </p>
    </div>

    <section
      aria-labelledby="aplikace-funkce"
      className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4"
    >
      <h2 id="aplikace-funkce" className="text-2xl font-black text-slate-900">
        Co aplikace umí
      </h2>
      <ul className="space-y-3">
        {androidApp.features.map((feature) => (
          <li key={feature} className="flex gap-3 text-base text-slate-800 leading-relaxed">
            <CheckCircle2
              className="w-5 h-5 mt-0.5 flex-shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </section>

    <section
      aria-labelledby="aplikace-instalace"
      className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4"
    >
      <h2 id="aplikace-instalace" className="text-2xl font-black text-slate-900">
        Instalace krok za krokem
      </h2>
      <ol className="space-y-3 list-decimal pl-6 text-base text-slate-800 leading-relaxed">
        {androidApp.installSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>

    <section
      aria-labelledby="aplikace-udaje"
      className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5"
    >
      <h2 id="aplikace-udaje" className="text-2xl font-black text-slate-900">
        Údaje o souboru a ověření
      </h2>
      <dl className="divide-y divide-slate-100">
        {detailRows.map(([label, value]) => (
          <div key={label} className="py-3 grid gap-1 sm:grid-cols-[190px_1fr] sm:gap-4">
            <dt className="text-sm font-black text-slate-600">{label}</dt>
            <dd className="text-base text-slate-900 leading-relaxed break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
        <p className="text-sm font-black text-slate-700">SHA-256</p>
        <code className="block text-sm text-slate-900 break-all leading-relaxed">
          {androidApp.sha256}
        </code>
        <p className="text-sm text-slate-600 leading-relaxed">
          Kontrolní součet musí přesně odpovídat staženému souboru. Pokud se
          liší, soubor neinstalujte a stáhněte ho znovu z této stránky.
        </p>
      </div>
      <div className="space-y-2 text-base text-slate-800 leading-relaxed">
        <p><strong>Poznámky k verzi (česky):</strong> {androidApp.notesCs}</p>
        <p lang="sk"><strong>Poznámky k verzii (slovensky):</strong> {androidApp.notesSk}</p>
      </div>
    </section>

    <section
      aria-labelledby="aplikace-opravneni"
      className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4"
    >
      <h2
        id="aplikace-opravneni"
        className="text-2xl font-black text-slate-900 flex items-center gap-3"
      >
        <ShieldCheck className="w-7 h-7 text-emerald-600" aria-hidden="true" />
        Oprávnění a soukromí
      </h2>
      <ul className="space-y-3">
        {androidApp.permissions.map((permission) => (
          <li key={permission} className="flex gap-3 text-base text-slate-800 leading-relaxed">
            <CheckCircle2
              className="w-5 h-5 mt-0.5 flex-shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{permission}</span>
          </li>
        ))}
      </ul>
    </section>

    <section
      aria-labelledby="aplikace-omezeni"
      className="bg-amber-50 rounded-3xl p-6 sm:p-8 border border-amber-200 space-y-4"
    >
      <h2
        id="aplikace-omezeni"
        className="text-2xl font-black text-slate-900 flex items-center gap-3"
      >
        <TriangleAlert className="w-7 h-7 text-amber-600" aria-hidden="true" />
        Co je dobré vědět
      </h2>
      <ul className="space-y-3">
        {androidApp.limitations.map((line) => (
          <li key={line} className="text-base text-slate-800 leading-relaxed flex gap-3">
            <span
              aria-hidden="true"
              className="mt-2 w-2 h-2 rounded-full bg-amber-500 flex-shrink-0"
            />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </section>

    <div className="flex flex-col sm:flex-row gap-3">
      <button
        type="button"
        onClick={() => onNavigate?.('/changelog')}
        className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
      >
        <span>Changelog funkcí</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onNavigate?.('/projekty')}
        className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
      >
        <span>Projekty Synthesis</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onNavigate?.('/sofie')}
        className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
      >
        <span>Profil Sofie</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>

    <p className="text-sm text-slate-500 text-center">
      Tuto stránku najdete také na adresách{' '}
      {ANDROID_APP_ALIASES.filter((alias) => `/${alias}` !== ANDROID_APP_PATH)
        .map((alias) => `/${alias}`)
        .join(', ')}
      .
    </p>
  </div>
);
