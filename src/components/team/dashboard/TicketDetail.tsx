import React from 'react';
import {
  UserPlus,
  MessageSquare,
  Lock,
  Send,
} from 'lucide-react';
import { getStatusBadge, getPriorityBadge } from './badges';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';
import { teamRoleLabel } from './types';

type TicketDetailProps = Pick<TeamCenterDashboardState, 'activeTab' | 'selectedTicket' | 'setSelectedTicket' | 'loadTickets' | 'isCoordinatorOrAdmin' | 'setSelectedAssigneeId' | 'setShowAssignModal' | 'handleStatusChange' | 'handleSendReply' | 'isInternalNote' | 'setIsInternalNote' | 'replyContent' | 'setReplyContent' | 'newStatusOnReply' | 'setNewStatusOnReply' | 'sendingReply'>;

export const TicketDetail: React.FC<TicketDetailProps> = ({ activeTab, selectedTicket, setSelectedTicket, loadTickets, isCoordinatorOrAdmin, setSelectedAssigneeId, setShowAssignModal, handleStatusChange, handleSendReply, isInternalNote, setIsInternalNote, replyContent, setReplyContent, newStatusOnReply, setNewStatusOnReply, sendingReply }) => {
  return (
    <>
      {/* ---------------------------------------------------- */}
      {/* TICKET DETAIL & REPLY VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'tickets' && selectedTicket && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setSelectedTicket(null);
                loadTickets();
              }}
              className="text-xs font-bold text-slate-600 hover:text-blue-700 flex items-center gap-1.5 cursor-pointer"
            >
              ← Zpět na seznam tiketů
            </button>

            <div className="flex items-center gap-2">
              {isCoordinatorOrAdmin && (
                <button
                  onClick={() => {
                    setSelectedAssigneeId(selectedTicket.assignedToId || '');
                    setShowAssignModal(true);
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Přiřadit / Přerozdělit
                </button>
              )}

              <select
                value={selectedTicket.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="text-xs bg-white border border-slate-300 rounded-xl px-3 py-1.5 font-bold text-slate-800 shadow-2xs"
              >
                <option value="open">Otevřený</option>
                <option value="in_progress">V řešení</option>
                <option value="resolved">Vyřešený</option>
                <option value="closed">Uzavřený</option>
              </select>
            </div>
          </div>

          {/* Ticket Header Card */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {getStatusBadge(selectedTicket.status)}
                {getPriorityBadge(selectedTicket.priority)}
                <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                  {selectedTicket.category}
                </span>
              </div>
              <div className="text-xs text-slate-400 font-mono">
                ID: {selectedTicket.id}
              </div>
            </div>

            <h2 className="text-xl font-bold text-slate-900">{selectedTicket.subject}</h2>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
              {selectedTicket.description}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Klient</span>
                <strong className="text-slate-900">{selectedTicket.user?.name}</strong> ({selectedTicket.user?.email})
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Přiřazený řešitel</span>
                {selectedTicket.assignedTo ? (
                  <strong className="text-blue-700">{selectedTicket.assignedTo.name} ({teamRoleLabel(selectedTicket.assignedTo.role)})</strong>
                ) : (
                  <span className="text-amber-600 font-bold">Nepřiřazeno</span>
                )}
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Vytvořeno</span>
                <span>{new Date(selectedTicket.createdAt).toLocaleString('cs-CZ')}</span>
              </div>
            </div>
          </div>

          {/* Message Thread */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              Průběh komunikace & Interní poznámky
            </h3>

            <div className="space-y-4">
              {selectedTicket.messages && selectedTicket.messages.length > 0 ? (
                selectedTicket.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-2xl border text-xs leading-relaxed ${
                      msg.isInternal
                        ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                        : msg.user?.id === selectedTicket.userId
                        ? 'bg-slate-50 border-slate-200 text-slate-800'
                        : 'bg-blue-50/80 border-blue-200 text-blue-950'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-black/5">
                      <div className="flex items-center gap-2">
                        <strong className="font-bold">{msg.user?.name}</strong>
                        <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-white/60 font-mono font-bold">
                          {teamRoleLabel(msg.user?.role)}
                        </span>
                        {msg.isInternal && (
                          <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-900 text-[10px] font-black flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            INTERNÍ POZNÁMKA (Klient nevidí)
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {new Date(msg.createdAt).toLocaleString('cs-CZ')}
                      </span>
                    </div>

                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-slate-400 text-xs">
                  Zatím žádné další zprávy v tomto vlákně.
                </div>
              )}
            </div>

            {/* Composer */}
            <form onSubmit={handleSendReply} className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span className={isInternalNote ? 'text-amber-800 flex items-center gap-1 font-black' : ''}>
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      Uložit jako interní poznámku pro tým
                    </span>
                  </label>
                </div>

                <div className="text-[11px] text-slate-400">
                  {isInternalNote ? 'Tuto zprávu uvidí pouze ověření členové týmu.' : 'Tato odpověď bude odeslána klientovi.'}
                </div>
              </div>

              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder={
                  isInternalNote
                    ? 'Zadejte interní poznámku k případu (např. doporučený další postup, kontakt na OSPOD...)'
                    : 'Napište věcnou a empatickou odpověď pro klienta...'
                }
                rows={4}
                className={`w-full p-3.5 rounded-2xl border text-xs leading-relaxed focus:outline-none focus:ring-2 ${
                  isInternalNote
                    ? 'bg-amber-50/40 border-amber-300 focus:ring-amber-500'
                    : 'bg-white border-slate-200 focus:ring-blue-500'
                }`}
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500 font-medium">Nastavit stav na:</span>
                  <select
                    value={newStatusOnReply}
                    onChange={(e) => setNewStatusOnReply(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-slate-700"
                  >
                    <option value="">Ponechat stávající</option>
                    <option value="in_progress">V řešení</option>
                    <option value="resolved">Vyřešený</option>
                    <option value="closed">Uzavřený</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={sendingReply || !replyContent.trim()}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                    isInternalNote
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-blue-800 hover:bg-blue-900 text-white'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingReply ? 'Ukládám...' : isInternalNote ? 'Uložit interní záznam' : 'Odeslat odpověď'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
