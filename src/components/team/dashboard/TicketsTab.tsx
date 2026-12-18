import React from 'react';
import {
  RefreshCw,
  Inbox,
  Lock,
  Check,
  Eye,
} from 'lucide-react';
import { getStatusBadge, getPriorityBadge } from './badges';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';

type TicketsTabProps = Pick<TeamCenterDashboardState, 'activeTab' | 'selectedTicket' | 'ticketView' | 'setTicketView' | 'stats' | 'isCoordinatorOrAdmin' | 'statusFilter' | 'setStatusFilter' | 'loadTickets' | 'loading' | 'tickets' | 'handleSelfAssign' | 'openTicketDetail'>;

export const TicketsTab: React.FC<TicketsTabProps> = ({ activeTab, selectedTicket, ticketView, setTicketView, stats, isCoordinatorOrAdmin, statusFilter, setStatusFilter, loadTickets, loading, tickets, handleSelfAssign, openTicketDetail }) => {
  return (
    <>
      {/* ---------------------------------------------------- */}
      {/* 2. TICKETS & SUPPORT TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'tickets' && !selectedTicket && (
        <div className="space-y-6">
          {/* Sub-view switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl">
              <button
                onClick={() => setTicketView('my')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  ticketView === 'my'
                    ? 'bg-white text-blue-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Přiděleno mně ({stats.myAssigned})
              </button>
              <button
                onClick={() => setTicketView('triage')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  ticketView === 'triage'
                    ? 'bg-white text-amber-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Fronta Triage ({stats.unassignedTriage})
              </button>
              {isCoordinatorOrAdmin && (
                <button
                  onClick={() => setTicketView('all')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    ticketView === 'all'
                      ? 'bg-white text-purple-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Všechny tikety ({stats.totalOpen})
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 font-medium"
              >
                <option value="all">Všechny stavy</option>
                <option value="open">Otevřené</option>
                <option value="in_progress">V řešení</option>
                <option value="resolved">Vyřešené</option>
                <option value="closed">Uzavřené</option>
              </select>

              <button
                onClick={loadTickets}
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
                title="Obnovit seznam"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Tickets List */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                Načítám klientské požadavky...
              </div>
            ) : tickets.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-700">Žádné tikety v této frontě</div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {ticketView === 'triage'
                    ? 'Ve frontě Triage nejsou žádné nepřiřazené požadavky. Všechny případy jsou v péči mentorů.'
                    : 'V této kategorii nemáte v tuto chvíli žádné aktivní požadavky.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-5 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {getStatusBadge(ticket.status)}
                        {getPriorityBadge(ticket.priority)}
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono font-medium">
                          {ticket.category}
                        </span>
                        {ticket.internalNotesCount && ticket.internalNotesCount > 0 ? (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-bold flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            {ticket.internalNotesCount} poznámek
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {ticket.subject}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span>Klient: <strong>{ticket.user?.name || 'Anonym'}</strong> ({ticket.user?.email})</span>
                        <span>•</span>
                        <span>
                          Řešitel:{' '}
                          {ticket.assignedTo ? (
                            <strong className="text-blue-700">{ticket.assignedTo.name}</strong>
                          ) : (
                            <span className="text-amber-600 font-bold">Nepřiřazeno (Triage)</span>
                          )}
                        </span>
                        <span>•</span>
                        <span>{new Date(ticket.createdAt).toLocaleDateString('cs-CZ')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {!ticket.assignedToId && (
                        <button
                          onClick={() => handleSelfAssign(ticket.id)}
                          className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Převzít k řešení
                        </button>
                      )}

                      <button
                        onClick={() => openTicketDetail(ticket.id)}
                        className="px-4 py-1.5 bg-blue-800 hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Otevřít detail
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
