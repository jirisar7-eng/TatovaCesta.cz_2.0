import React from 'react';
import {
  BookOpen,
} from 'lucide-react';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';

type KnowledgeTabProps = Pick<TeamCenterDashboardState, 'activeTab' | 'knowledgeItems'>;

export const KnowledgeTab: React.FC<KnowledgeTabProps> = ({ activeTab, knowledgeItems }) => {
  return (
    <>
      {/* ---------------------------------------------------- */}
      {/* 4. KNOWLEDGE BASE TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'knowledge' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              Znalostní báze & Metodické postupy pro tým
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Doporučené krizové postupy, vzory podání a etický kodex dobrovolníka spolku.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {knowledgeItems.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-4"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-2 mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 text-xs text-slate-700 font-mono whitespace-pre-wrap leading-relaxed">
                  {item.content}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
