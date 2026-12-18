import React, { useState } from 'react';
import { BrandingManager } from './BrandingManager';
import { ThemeManager } from './ThemeManager';
import { AuditLogViewer } from './AuditLogViewer';
import { AuditCenter } from './AuditCenter';

const SubTabs: React.FC<{ tabs: string[]; active: number; onChange: (i: number) => void }> = ({ tabs, active, onChange }) => (
  <div className="flex gap-2 mb-4" role="tablist">
    {tabs.map((t, i) => (
      <button key={t} role="tab" aria-selected={active === i} onClick={() => onChange(i)}
        className={`px-4 py-2 rounded-2xl text-xs font-bold ${active === i ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-700'}`}>{t}</button>
    ))}
  </div>
);

/** Sloučené Theme & Colors + Branding & Logo (dřív dvě položky menu). */
export const AppearanceManager: React.FC<{ initial?: 'branding' | 'theme' }> = ({ initial = 'branding' }) => {
  const [tab, setTab] = useState(initial === 'theme' ? 1 : 0);
  return <div><SubTabs tabs={['Branding & Logo', 'Theme & Colors']} active={tab} onChange={setTab} />{tab === 0 ? <BrandingManager /> : <ThemeManager />}</div>;
};

/** Sloučený Audit Log + Audit Center (dřív dvě položky menu). */
export const AuditManager: React.FC<{ initial?: 'audit' | 'audits' }> = ({ initial = 'audit' }) => {
  const [tab, setTab] = useState(initial === 'audits' ? 1 : 0);
  return <div><SubTabs tabs={['Audit Log (provozní)', 'Audit Center (vývojové zprávy)']} active={tab} onChange={setTab} />{tab === 0 ? <AuditLogViewer /> : <AuditCenter />}</div>;
};
