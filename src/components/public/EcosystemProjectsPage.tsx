import React, { useEffect, useState } from 'react';
import {
  ECOSYSTEM_GROUPS,
  ECOSYSTEM_PROJECTS,
  EcosystemProject,
} from '../../config/ecosystemProjects';

// Rozcestník ekosystému Synthesis (vlna N). Data bere z
// /api/ecosystem/projects (rozcestník Synthesis Controlu, když je
// napojený), jinak statický katalog jako fallback.
interface Props { onNavigate?: (path: string) => void }

const StatusBadge: React.FC<{ status: EcosystemProject['status'] }> = ({ status }) =>
  status === 'bezi' ? (
    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1">Běží</span>
  ) : (
    <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1">Připravujeme</span>
  );

const ProjectCard: React.FC<{ project: EcosystemProject }> = ({ project }) => {
  const body = (
    <>
      <span className="flex items-start justify-between gap-3 mb-1">
        <span className="font-bold text-slate-900">{project.name}</span>
        <StatusBadge status={project.status} />
      </span>
      <span className="text-sm text-slate-600 block">{project.description}</span>
    </>
  );
  const cls = 'text-left bg-white rounded-2xl p-5 border border-slate-200 block';
  return project.url ? (
    <a href={project.url} target="_blank" rel="noopener noreferrer" className={`${cls} hover:border-blue-300 hover:shadow-sm transition-all`}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
};

export const EcosystemProjectsPage: React.FC<Props> = ({ onNavigate }) => {
  const [projects, setProjects] = useState<EcosystemProject[]>(ECOSYSTEM_PROJECTS);

  useEffect(() => {
    let alive = true;
    fetch('/api/ecosystem/projects')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && Array.isArray(data?.projects) && data.projects.length) {
          setProjects(data.projects);
        }
      })
      .catch(() => { /* fallback: statický katalog */ });
    return () => { alive = false; };
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-4">Projekty Synthesis</h1>
      <p className="text-slate-600 leading-relaxed mb-4 max-w-3xl">
        Táta má právo zastřešuje celý ekosystém Synthesis. Některé projekty sdílejí
        účet, správu a pravidla, jiné mají společné jen zakladatele, značku Synthesis
        a případně jednotnou administraci Synthesis Control.
      </p>
      <p className="text-sm text-slate-500 mb-10 max-w-3xl">
        U každého projektu uvádíme skutečný stav. Co je označené „Připravujeme“,
        zatím veřejně neběží a nemá odkaz.
      </p>

      {ECOSYSTEM_GROUPS.map((group) => (
        <section key={group.key} className="mb-12">
          <h2 className="text-2xl font-black text-slate-900 mb-2">{group.title}</h2>
          <p className="text-slate-600 leading-relaxed mb-5 max-w-3xl">{group.description}</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {projects.filter((p) => p.group === group.key).map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
        </section>
      ))}

      <div className="grid sm:grid-cols-2 gap-4">
        <button
          onClick={() => onNavigate && onNavigate('/o-projektu')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer"
        >
          <span className="font-bold text-slate-900 block mb-1">O projektu Táta má právo</span>
          <span className="text-sm text-slate-600 block">Proč portál vznikl a komu pomáhá.</span>
        </button>
        <button
          onClick={() => onNavigate && onNavigate('/dobrovolnictvi')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer"
        >
          <span className="font-bold text-slate-900 block mb-1">Dobrovolnictví</span>
          <span className="text-sm text-slate-600 block">Zapojte se do projektů Synthesis jako dobrovolník.</span>
        </button>
      </div>
    </div>
  );
};
