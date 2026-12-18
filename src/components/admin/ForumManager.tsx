import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/apiClient';
import { MessageSquare, Trash2, Users } from 'lucide-react';

// Administrace fóra a mentoringu.
// Fórum: backend /api/forum, moderace vyžaduje oprávnění moderator.moderate.
// Mentoring: napojený na týmové tikety a dobrovolníky (/api/team), mentor je
// dobrovolník přiřazený k tiketu klienta.
export const ForumManager: React.FC = () => {
  const [threads, setThreads] = useState<any[]>([]);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [error, setError] = useState<string>('');

  const load = async () => {
    try {
      const res = await apiFetch('/api/forum/threads');
      if (res.ok) setThreads(await res.json());
    } catch {}
    try {
      const res = await apiFetch('/api/team/volunteers');
      if (res.ok) setVolunteers(await res.json());
    } catch {}
    try {
      const res = await apiFetch('/api/team/tickets/triage');
      if (res.ok) setTickets(await res.json());
    } catch {}
  };

  useEffect(() => { load(); }, []);

  const deleteThread = async (id: string) => {
    if (!window.confirm('Opravdu smazat celé vlákno včetně odpovědí?')) return;
    const res = await apiFetch(`/api/forum/threads/${id}`, { method: 'DELETE' });
    if (res.ok) load();
    else setError('Smazání se nepodařilo. Moderace vyžaduje oprávnění moderator.moderate.');
  };

  const deletePost = async (id: string) => {
    if (!window.confirm('Opravdu smazat tento příspěvek?')) return;
    const res = await apiFetch(`/api/forum/posts/${id}`, { method: 'DELETE' });
    if (res.ok) load();
    else setError('Smazání se nepodařilo. Moderace vyžaduje oprávnění moderator.moderate.');
  };

  return (
    <div className="space-y-6">
      {error && <div className="bg-rose-50 text-rose-800 text-sm rounded-2xl p-4">{error}</div>}

      <div className="bg-white rounded-3xl border border-slate-200 p-6">
        <h3 className="font-black text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-4 h-4" /> Fórum – vlákna ({threads.length})
        </h3>
        {threads.length === 0 && (
          <p className="text-sm text-slate-500 mt-3">Zatím žádná vlákna. Nová vznikají z veřejného fóra na /forum.</p>
        )}
        <div className="mt-4 space-y-3">
          {threads.map((t) => (
            <div key={t.id} className="border border-slate-100 rounded-2xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{t.title}</div>
                  <div className="text-xs text-slate-500">{t.author} · {t.category} · odpovědí: {t.repliesCount ?? t.posts?.length ?? 0}</div>
                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{t.content}</p>
                </div>
                <button onClick={() => deleteThread(t.id)} className="text-rose-600 hover:text-rose-800 shrink-0" title="Smazat vlákno">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {(t.posts || []).map((p: any) => (
                <div key={p.id} className="flex items-start justify-between gap-3 mt-2 pl-4 border-l-2 border-slate-100">
                  <p className="text-sm text-slate-600"><strong>{p.author}:</strong> {p.text || p.content}</p>
                  <button onClick={() => deletePost(p.id)} className="text-rose-500 hover:text-rose-700 shrink-0" title="Smazat příspěvek">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6">
        <h3 className="font-black text-slate-900 flex items-center gap-2">
          <Users className="w-4 h-4" /> Mentoring – dobrovolníci a tikety
        </h3>
        <p className="text-sm text-slate-500 mt-2">
          Mentor je dobrovolník přiřazený k tiketu klienta v Team Centeru. Přiřazování a odpovědi
          probíhají přes týmové tikety, tady je přehled.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase">Dobrovolníci ({volunteers.length})</div>
            {volunteers.length === 0 && <p className="text-sm text-slate-500 mt-2">Žádní dobrovolníci k zobrazení.</p>}
            {volunteers.map((v: any) => (
              <div key={v.id} className="text-sm text-slate-700 mt-1">{v.name} <span className="text-slate-400">({v.role})</span></div>
            ))}
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase">Tikety ve frontě ({tickets.length})</div>
            {tickets.length === 0 && <p className="text-sm text-slate-500 mt-2">Fronta tiketů je prázdná.</p>}
            {tickets.map((t: any) => (
              <div key={t.id} className="text-sm text-slate-700 mt-1">
                {t.subject || t.title || t.id} <span className="text-slate-400">({t.status})</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
