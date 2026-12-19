import React from 'react';
import {
  Boxes,
  ExternalLink,
  FileText,
  Gauge,
  ServerCog,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { COCKPIT_BASE_URL, COCKPIT_LINKS, type CockpitLink } from '../../config/cockpitLinks';

const ICONS: Record<CockpitLink['id'], React.ComponentType<{ className?: string }>> = {
  overview: Gauge,
  terminal: Terminal,
  containers: Boxes,
  logs: FileText,
  services: ServerCog,
};

export const CockpitManagement: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-black tracking-tight text-slate-900">Server přes Cockpit</h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
        Správa serveru běží v samostatné konzoli Cockpit. Odkazy se otevírají v novém okně
        a vyžadují samostatné přihlášení serverovým účtem; oprávnění určuje Cockpit, ne portál.
      </p>
    </div>

    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <p>
          Portál server přímo neovládá: nemá připojený Docker socket ani proxy k němu.
          Stav Cockpitu ani kontejnerů se z této stránky neověřuje, takže tu nenajdete
          žádný předstíraný stav „připojeno“.
        </p>
      </div>
    </div>

    <div className="grid gap-4 sm:grid-cols-2">
      {COCKPIT_LINKS.map((link) => {
        const Icon = ICONS[link.id];
        return (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-h-28 flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="flex items-center gap-3">
                <span className="rounded-2xl bg-slate-100 p-3 text-slate-700 group-hover:bg-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-base font-black text-slate-900">{link.title}</span>
              </span>
              <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            </span>
            <span className="mt-3 text-sm leading-relaxed text-slate-600">{link.description}</span>
          </a>
        );
      })}
    </div>

    <p className="text-sm text-slate-600">
      Základní adresa:{' '}
      <a
        href={COCKPIT_BASE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
      >
        cockpit.tatovacesta.cz
      </a>
      . Pokud některý modul v Cockpitu chybí, není na serveru nainstalovaný nebo k němu
      přihlášený serverový účet nemá oprávnění.
    </p>
  </div>
);
