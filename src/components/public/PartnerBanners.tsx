import React, { useState } from 'react';
import { Copy, Check, Download, ImageIcon } from 'lucide-react';
import { PARTNER_BANNERS, BANNER_THEMES, bannerPath, bannerEmbedCode, bannerThemeInfo, type BannerTheme, type PartnerBanner } from './partnerBanners';

/** Bannery pro partnery: náhled, stažení a kód pro vložení na vlastní web. */
export const PartnerBanners: React.FC = () => {
  const [theme, setTheme] = useState<BannerTheme>('svetly');
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (b: PartnerBanner) => {
    const code = bannerEmbedCode(b, theme);
    try {
      await navigator.clipboard.writeText(code);
      setCopied(`${b.width}x${b.height}`);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied(null);
    }
  };

  return (
    <section className="max-w-5xl mx-auto" aria-labelledby="bannery-pro-partnery">
      <h2 id="bannery-pro-partnery" className="text-xl md:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
        <ImageIcon className="w-6 h-6 text-blue-700" /> Bannery pro partnery
      </h2>
      <p className="text-sm md:text-base text-slate-600 mt-2 leading-relaxed">
        Podporujete projekt Táta má právo? Dejte si na svůj web náš banner. Vyberte si z šesti stylů
        a osmi rozměrů, zkopírujte kód a vložte ho do stránky – obrázek se načte z tatovacesta.cz.
        Banner si můžete i stáhnout jako obrázek.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5" role="group" aria-label="Styl banneru">
        {BANNER_THEMES.map(t => (
          <button
            key={t.id}
            type="button"
            aria-pressed={theme === t.id}
            onClick={() => setTheme(t.id)}
            className={`min-h-11 px-4 py-3 rounded-xl text-left border ${theme === t.id ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-slate-700 border-slate-300'}`}
          >
            <span className="block text-sm font-bold">{t.label}</span>
            <span className={`block text-sm mt-1 ${theme === t.id ? 'text-blue-100' : 'text-slate-500'}`}>{t.description}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-slate-600 mt-3">
        Zvolený styl: <strong>{bannerThemeInfo(theme).label}</strong> – náhledy níže se přepnou podle něj.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        {PARTNER_BANNERS.map(b => {
          const key = `${b.width}x${b.height}`;
          return (
            <article key={key} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">{b.label} px</h3>
              <p className="text-sm text-slate-600 mt-1">{b.usage}</p>
              <div className={`mt-4 rounded-xl p-3 flex items-center justify-center overflow-x-auto ${'bg-slate-50'}`}>
                <img
                  src={bannerPath(b, theme)}
                  width={b.width}
                  height={b.height}
                  alt={`Banner ${bannerThemeInfo(theme).label}, ${b.label} px`}
                  loading="lazy"
                  className="max-w-full h-auto"
                  style={{ maxHeight: 220, width: 'auto' }}
                />
              </div>
              <label className="block text-sm font-semibold text-slate-700 mt-4" htmlFor={`kod-${key}`}>
                Kód pro vložení
              </label>
              <textarea
                id={`kod-${key}`}
                readOnly
                rows={3}
                value={bannerEmbedCode(b, theme)}
                onFocus={e => e.target.select()}
                className="w-full mt-1 rounded-xl border border-slate-300 p-3 text-xs font-mono text-slate-700 bg-slate-50"
              />
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => copy(b)}
                  className="min-h-11 px-4 rounded-xl bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-2"
                >
                  {copied === key ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied === key ? 'Zkopírováno' : 'Kopírovat kód'}
                </button>
                <a
                  href={bannerPath(b, theme)}
                  download={`tata-ma-pravo-banner-${key}-${theme}.png`}
                  className="min-h-11 px-4 rounded-xl border border-slate-300 text-slate-700 text-sm font-bold inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Stáhnout obrázek
                </a>
              </div>
            </article>
          );
        })}
      </div>
      <p className="text-sm text-slate-500 mt-5">
        Prosíme, banner nijak neupravujte a používejte ho jen v souvislosti s projektem Táta má právo.
        Uvedení banneru samo o sobě neznamená partnerskou dohodu – partnery evidujeme v administraci výše.
      </p>
    </section>
  );
};
