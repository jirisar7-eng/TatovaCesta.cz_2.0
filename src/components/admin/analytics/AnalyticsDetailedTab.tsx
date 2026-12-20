import React from 'react';
import { BarChart3, Clock3, MonitorSmartphone, MousePointerClick, Users } from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

const trend = (v: number | null) => v === null ? 'Bez srovnatelného předchozího období' : `${v > 0 ? '+' : ''}${v} % oproti předchozímu období`;
const pctLabel = (v: number | null) => v === null ? '—' : `${v} %`;
const duration = (s: number | null) => s === null ? '—' : s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;

function Bars({ title, rows }: { title: string; rows: { label: string; sessions: number; share: number | null }[] }) {
  return <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
    <h3 className="font-black text-slate-900 mb-4">{title}</h3>
    {rows.length === 0 ? <p className="text-sm text-slate-500">Zatím žádná data.</p> : <div className="space-y-3">
      {rows.map((r) => <div key={r.label}>
        <div className="flex justify-between gap-3 text-sm"><span className="font-semibold text-slate-800">{r.label}</span><span>{r.sessions} relací · {pctLabel(r.share)}</span></div>
        <div className="h-2 bg-slate-100 rounded-full mt-1"><div className="h-2 bg-blue-700 rounded-full" style={{ width: `${r.share === null ? 0 : Math.min(100, r.share)}%` }} /></div>
      </div>)}
    </div>}
  </section>;
}

export const AnalyticsDetailedTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, detailedData: d } = analytics;
  if (activeTab !== 'detailed') return null;
  if (!d) return <div className="bg-white rounded-3xl p-6 border border-slate-200 text-sm text-slate-600">Detailní statistiky se načítají…</div>;
  const maxDay = Math.max(1, ...d.daily.map((x) => x.sessions));
  const cards = [
    ['Návštěvy (relace)', d.totals.sessions, trend(d.comparison.sessions), Users],
    ['Návštěvníci', d.totals.visitors, `${d.totals.newVisitors} nových · ${d.totals.returningVisitors} vracejících se`, Users],
    ['Zobrazení stránek', d.totals.pageViews, trend(d.comparison.pageViews), MousePointerClick],
    ['Události celkem', d.totals.events, trend(d.comparison.events), BarChart3],
    ['Stránek na návštěvu', d.totals.avgPagesPerSession ?? '—', `Míra okamžitého odchodu ${pctLabel(d.totals.bounceRate)}`, MousePointerClick],
    ['Průměrná doba návštěvy', duration(d.totals.avgSessionSeconds), 'Jen relace s více událostmi', Clock3],
    ['Registrované relace', d.totals.registeredSessions, `Anonymní ${d.totals.anonymousSessions}`, Users],
    ['Nejsilnější hodina', d.peakHour ? `${d.peakHour.hour}:00` : '—', d.peakDay ? `Nejsilnější den ${d.peakDay.date}` : 'Zatím bez dat', Clock3],
  ] as const;
  return <div className="space-y-6 text-sm">
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
      <h2 className="text-xl font-black text-slate-900 flex gap-2 items-center"><BarChart3 className="w-6 h-6 text-blue-800" />Detailní statistiky návštěvnosti a služeb</h2>
      <p className="text-slate-600 mt-2">Reálná anonymizovaná data za zvolené období. Bez IP adres a obsahu případů; zařízení, prohlížeč a zdroj se ukládají jen jako kategorie.</p>
      <p className="text-slate-500 mt-1">Pokrytí dat: zařízení {pctLabel(d.dataQuality.deviceCoverage)}, zdroj návštěvy {pctLabel(d.dataQuality.sourceCoverage)}, sledovaných služeb {d.dataQuality.trackedServices}.</p>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(([label, value, note, Icon]) => <div key={label} className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
        <div className="flex justify-between"><span className="font-bold text-slate-600">{label}</span><Icon className="w-5 h-5 text-blue-800" /></div>
        <div className="text-3xl font-black text-slate-900 mt-3">{value}</div><p className="text-slate-500 mt-1">{note}</p>
      </div>)}
    </div>

    <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm overflow-x-auto">
      <h3 className="font-black text-slate-900 mb-4">Vývoj návštěvnosti po dnech</h3>
      <div className="flex items-end gap-1 min-w-[640px] h-44">
        {d.daily.map((day) => <div key={day.date} className="flex-1 flex flex-col items-center justify-end h-full" title={`${day.date}: ${day.sessions} relací, ${day.pageViews} zobrazení`}>
          <span className="text-[11px] font-bold">{day.sessions || ''}</span>
          <div className="w-full max-w-8 bg-blue-700 rounded-t-lg" style={{ height: `${Math.max(2, day.sessions / maxDay * 120)}px` }} />
          <span className="text-[10px] text-slate-500 mt-1 rotate-0">{day.date.slice(5)}</span>
        </div>)}
      </div>
    </section>

    <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm overflow-x-auto">
      <h3 className="font-black text-slate-900">Co lidé používají — služby a nástroje</h3>
      <p className="text-slate-500 mt-1 mb-4">Seřazeno podle počtu relací. Trend porovnává události s předchozím stejně dlouhým obdobím.</p>
      <table className="w-full text-left min-w-[900px]"><thead><tr className="border-b text-slate-500">
        {['Služba','Relace','Podíl','Návštěvníci','Stránky','Otevření','Použití','Dokončení','Úspěšnost','Hledání','Stažení','Formuláře','Trend'].map((h)=><th key={h} className="py-3 pr-3">{h}</th>)}
      </tr></thead><tbody className="divide-y">
        {d.services.map((s)=><tr key={s.id}><td className="py-3 pr-3 font-bold">{s.label}</td><td>{s.sessions}</td><td>{pctLabel(s.sessionShare)}</td><td>{s.visitors}</td><td>{s.pageViews}</td><td>{s.opens}</td><td>{s.uses}</td><td>{s.completions}</td><td>{pctLabel(s.completionRate)}</td><td>{s.searches}</td><td>{s.downloads}</td><td>{s.forms}</td><td className={s.trend===null?'text-slate-500 font-bold':s.trend>=0?'text-emerald-700 font-bold':'text-rose-700 font-bold'}>{s.trend===null?'—':`${s.trend>0?'+':''}${s.trend} %`}</td></tr>)}
      </tbody></table>
      {d.services.length===0 && <p className="text-slate-500 py-4">Zatím žádné zaznamenané použití služeb.</p>}
    </section>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm overflow-x-auto">
        <h3 className="font-black text-slate-900 mb-4">Nejnavštěvovanější stránky</h3>
        <table className="w-full text-left min-w-[560px]"><thead><tr className="border-b text-slate-500"><th className="py-2">Stránka</th><th>Zobrazení</th><th>Relace</th><th>Podíl</th><th>Vstupy</th><th>Odchody</th></tr></thead>
        <tbody className="divide-y">{d.pages.map((p)=><tr key={p.route}><td className="py-2.5 pr-3"><code>{p.route}</code></td><td>{p.views}</td><td>{p.sessions}</td><td>{pctLabel(p.share)}</td><td>{p.entries}</td><td>{p.exits}</td></tr>)}</tbody></table>
      </section>
      <section className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
        <h3 className="font-black text-slate-900 mb-4">Typy událostí</h3>
        <div className="space-y-3">{d.eventTypes.map((e)=><div key={e.id} className="flex justify-between gap-3"><span>{e.label}</span><strong>{e.count} · {pctLabel(e.share)}</strong></div>)}</div>
        <h3 className="font-black text-slate-900 mt-6 mb-3">Dny v týdnu</h3>
        <div className="space-y-2">{d.weekdays.map((w)=><div key={w.label} className="flex justify-between"><span>{w.label}</span><strong>{w.sessions} relací · {w.pageViews} stránek</strong></div>)}</div>
      </section>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <Bars title="Zařízení" rows={d.devices} /><Bars title="Prohlížeče" rows={d.browsers} /><Bars title="Operační systémy" rows={d.operatingSystems} />
      <Bars title="Odkud lidé přicházejí" rows={d.sources} /><Bars title="Kampaně (UTM)" rows={d.campaigns} /><Bars title="Jazyky" rows={d.languages} />
    </div>
    <p className="text-slate-500 flex gap-2 items-center"><MonitorSmartphone className="w-4 h-4" />Starší události bez zařízení/zdroje se zobrazují jako „Neznámé“; nové návštěvy už tyto kategorie nesou.</p>
  </div>;
};
