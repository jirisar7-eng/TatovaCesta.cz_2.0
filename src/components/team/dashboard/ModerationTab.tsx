import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';

type Props = Pick<TeamCenterDashboardState, 'activeTab' | 'moderationSubjects' | 'moderationReviews' | 'canModerateSubjects' | 'canModerateReviews' | 'decideModeration' | 'currentUser'>;

export const ModerationTab: React.FC<Props> = ({ activeTab, moderationSubjects, moderationReviews, canModerateSubjects, canModerateReviews, decideModeration, currentUser }) => {
  const [reasons, setReasons] = useState<Record<string, string>>({});
  if (activeTab !== 'moderation') return null;
  const btn = 'min-h-[44px] px-4 rounded-xl text-sm font-bold cursor-pointer';
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" /> Moderace registru
        </h2>
        {!canModerateSubjects && !canModerateReviews && (
          <p className="text-sm text-slate-600">Pro moderaci nemáte oprávnění. Frontu vidí moderátoři a administrátoři.</p>
        )}
        {canModerateSubjects && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">Navržené instituce a pracovníci ({moderationSubjects.length})</h3>
            {moderationSubjects.length === 0 && <p className="text-sm text-slate-500">Žádný návrh nečeká na posouzení.</p>}
            {moderationSubjects.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="text-sm font-bold text-slate-900">{s.name}</div>
                <div className="text-sm text-slate-600">{[s.position, s.institution, s.city, s.region].filter(Boolean).join(' • ')}</div>
                <div className="flex flex-wrap gap-2 items-center">
                  <button disabled={s.createdById === currentUser?.id} title={s.createdById === currentUser?.id ? 'Vlastní návrh nemůžete schválit' : undefined}
                    onClick={() => decideModeration('subjects', s.id, 'approve')}
                    className={`${btn} bg-emerald-700 text-white disabled:opacity-40`}>Schválit</button>
                  <input value={reasons[s.id] || ''} onChange={(e) => setReasons({ ...reasons, [s.id]: e.target.value })}
                    placeholder="Důvod zamítnutí" className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm flex-1 min-w-[180px]" />
                  <button onClick={() => decideModeration('subjects', s.id, 'reject', reasons[s.id])}
                    className={`${btn} bg-white border border-rose-300 text-rose-700`}>Zamítnout</button>
                </div>
                {s.createdById === currentUser?.id && <p className="text-sm text-amber-700">Váš vlastní návrh — schválit ho musí někdo jiný.</p>}
              </div>
            ))}
          </div>
        )}
        {canModerateReviews && (
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-bold text-slate-800">Recenze čekající na schválení ({moderationReviews.length})</h3>
            {moderationReviews.length === 0 && <p className="text-sm text-slate-500">Žádná recenze nečeká na posouzení.</p>}
            {moderationReviews.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="text-sm font-bold text-slate-900">{r.subjekt?.name || 'Subjekt'} — {r.rating}/5</div>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{r.comment}</p>
                <div className="flex gap-2">
                  <button onClick={() => decideModeration('reviews', r.id, 'approve')} className={`${btn} bg-emerald-700 text-white`}>Schválit</button>
                  <button onClick={() => decideModeration('reviews', r.id, 'reject')} className={`${btn} bg-white border border-rose-300 text-rose-700`}>Zamítnout</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
