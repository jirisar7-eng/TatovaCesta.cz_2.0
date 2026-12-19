import React, { useEffect, useState } from 'react';
import {
  ECOSYSTEM_GROUPS,
  ECOSYSTEM_PROJECTS,
  EcosystemProject,
} from '../../config/ecosystemProjects';

// Rozcestník ekosystému Synthesis (vlna N, rozšířeno 19. 12. 2026
// o informace ke každému projektu). Data bere z /api/ecosystem/projects
// (rozcestník Synthesis Controlu, když je napojený), jinak statický
// katalog jako fallback. Stav i verze jsou pravdivé k datu zápisu.
interface Props { onNavigate?: (path: string) => void }

const StatusBadge: React.FC<{ status: EcosystemProject['status'] }> = ({ status }) =>
  status === 'bezi' ? (
    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1 shrink-0">Běží</span>
  ) : (
    <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1 shrink-0">Připravujeme</span>
  );

const ProjectCard: React.FC<{ project: EcosystemProject; onNavigate?: (path: string) => void }> = ({ project, onNavigate }) => (
  <article className="text-left bg-white rounded-2xl p-5 border border-slate-200 flex flex-col">
    <div className="flex items-start justify-between gap-3 mb-1">
      <h3 className="font-bold text-slate-900">{project.name}</h3>
      <StatusBadge status={project.status} />
    </div>
    <p className="text-sm text-slate-600 leading-relaxed">{project.description}</p>
    {project.audience && (
      <p className="text-sm text-slate-600 mt-3">
        <span className="font-bold text-slate-800">Pro koho: </span>{project.audience}
      </p>
    )}
    {Array.isArray(project.features) && project.features.length > 0 && (
      <ul className="mt-2 space-y-1">
        {project.features.map((f) => (
          <li key={f} className="text-sm text-slate-600 flex gap-2">
            <span aria-hidden="true" className="text-blue-600 font-bold">•</span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
    )}
    <div className="mt-4 pt-3 border-t border-slate-100 text-sm text-slate-500 space-y-1">
      {project.platform && <p><span className="font-bold text-slate-700">Platforma: </span>{project.platform}</p>}
      {project.statusNote && <p><span className="font-bold text-slate-700">Stav: </span>{project.statusNote}</p>}
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      {project.internalPath ? (
        <button
          onClick={() => onNavigate && onNavigate(project.internalPath!)}
          className="inline-flex items-center min-h-[44px] px-4 rounded-xl bg-blue-700 text-white text-sm font-bold hover:bg-blue-800 transition-colors cursor-pointer"
        >
          🌐 Web
        </button>
      ) : project.url ? (
        <a href={project.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] px-4 rounded-xl bg-blue-700 text-white text-sm font-bold hover:bg-blue-800 transition-colors">
          🌐 Web
        </a>
      ) : null}
      {project.apkUrl && (
        <a href={project.apkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] px-4 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 transition-colors">
          📱 APK
        </a>
      )}
      <a href={project.controlUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-bold hover:border-blue-400 transition-colors">
        🎛️ Control
      </a>
      <a href={project.statusUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-bold hover:border-blue-400 transition-colors">
        📊 Status
      </a>
    </div>
  </article>
);

export const EcosystemProjectsPage: React.FC<Props> = ({ onNavigate }) => {
  const [projects, setProjects] = useState<EcosystemProject[]>(ECOSYSTEM_PROJECTS);
  const [source, setSource] = useState<'control' | 'static' | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/ecosystem/projects')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && Array.isArray(data?.projects) && data.projects.length) {
          setProjects(data.projects);
          setSource(data.source === 'control' ? 'control' : 'static');
        }
      })
      .catch(() => { /* fallback: statický katalog */ });
    return () => { alive = false; };
  }, []);

  const running = projects.filter((p) => p.status === 'bezi').length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-4">Projekty Synthesis</h1>
      <p className="text-slate-600 leading-relaxed mb-4 max-w-3xl">
        Táta má právo zastřešuje celý ekosystém Synthesis. Některé projekty sdílejí
        účet, správu a pravidla, jiné mají společné jen zakladatele, značku Synthesis
        a případně jednotnou administraci Synthesis Control.
      </p>
      <p className="text-sm text-slate-500 mb-10 max-w-3xl">
        Celkem {projects.length} projektů, z toho {running} běží. U každého uvádíme,
        pro koho je, co umí, na čem běží a skutečný stav s verzí. Co je označené
        „Připravujeme“, zatím veřejně neběží a nemá veřejný web ani APK; odkazy na společný Control a status mají všechny projekty.
        {source === 'control' && ' Rozcestník je napojený na Synthesis Control.'}
        {source === 'static' && ' Synthesis Control teď neodpovídá, zobrazuje se uložený katalog.'}
      </p>

      {ECOSYSTEM_GROUPS.map((group) => (
        <section key={group.key} className="mb-12">
          <h2 className="text-2xl font-black text-slate-900 mb-2">{group.title}</h2>
          <p className="text-slate-600 leading-relaxed mb-5 max-w-3xl">{group.description}</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {projects.filter((p) => p.group === group.key).map((p) => (
              <ProjectCard key={p.slug} project={p} onNavigate={onNavigate} />
            ))}
          </div>
        </section>
      ))}

      <div className="grid sm:grid-cols-2 gap-4">
        <button
          onClick={() => onNavigate && onNavigate('/o-projektu')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer min-h-[44px]"
        >
          <span className="font-bold text-slate-900 block mb-1">O projektu Táta má právo</span>
          <span className="text-sm text-slate-600 block">Proč portál vznikl a komu pomáhá.</span>
        </button>
        <button
          onClick={() => onNavigate && onNavigate('/dobrovolnictvi')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer min-h-[44px]"
        >
          <span className="font-bold text-slate-900 block mb-1">Dobrovolnictví</span>
          <span className="text-sm text-slate-600 block">Zapojte se do projektů Synthesis jako dobrovolník.</span>
        </button>
        <a
          href="https://control.tatovacesta.cz/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all min-h-[44px] block"
        >
          <span className="font-bold text-slate-900 block mb-1">Synthesis Control</span>
          <span className="text-sm text-slate-600 block">Jednotná administrace projektů Synthesis. Přihlášení jen pro tým a dobrovolníky.</span>
        </a>
        <a
          href="https://control.tatovacesta.cz/muse"
          target="_blank"
          rel="noopener noreferrer"
          className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all min-h-[44px] block"
        >
          <span className="font-bold text-slate-900 block mb-1">Control pro Muse dobrovolníka</span>
          <span className="text-sm text-slate-600 block">
            Vlastní Muse dobrovolníka se připojuje vlastním tokenem v rozsahu jeho role.
            Token nikdy nepatří do chatu ani e-mailu.
          </span>
        </a>
        <a
          href="https://status.tatovacesta.cz/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all min-h-[44px] block"
        >
          <span className="font-bold text-slate-900 block mb-1">Status služeb Synthesis</span>
          <span className="text-sm text-slate-600 block">Verze a stavy projektů z živých endpointů.</span>
        </a>
      </div>
    </div>
  );
};
