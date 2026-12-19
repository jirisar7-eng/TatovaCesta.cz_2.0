export interface Ticket {
  id: string;
  subject: string;
  category: string;
  status: string;
  priority: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  lastActivityAt?: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  assignedToId?: string | null;
  assignedTo?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  assignedBy?: {
    id: string;
    name: string;
    email: string;
  } | null;
  assignedAt?: string | null;
  internalNotesCount?: number;
  _count?: {
    messages: number;
  };
  messages?: TicketMessage[];
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  userId: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
  };
}

export interface Volunteer {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  _count?: {
    assignedTickets: number;
  };
}

export interface TeamStats {
  totalOpen: number;
  unassignedTriage: number;
  myAssigned: number;
  resolvedCount: number;
  pendingSubjects: number;
  pendingReviews: number;
}

export const TEAM_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN_OWNER: 'Autor a majitel',
  SUPER_ADMIN: 'Super administrátor',
  SYSTEM_ADMIN: 'Systémový administrátor',
  ADMIN: 'Administrátor',
  MODERATOR: 'Moderátor',
  VOLUNTEER: 'Dobrovolník',
  LEGAL_EDITOR: 'Právní editor',
  CONTENT_MANAGER: 'Správce obsahu',
  VERIFIED_CONTRIBUTOR: 'Ověřený přispěvatel',
};
export const teamRoleLabel = (role?: string) => TEAM_ROLE_LABELS[role || ''] || role || '';
export interface ModerationSubject { id: string; type: string; name: string; position?: string | null; institution?: string | null; city: string; region: string; createdById?: string | null; createdAt: string }
export interface ModerationReview { id: string; rating: number; comment: string; isAnonymous: boolean; createdAt: string; subjekt?: { name: string } }
export interface KnowledgeItem { id: string; title: string; category: string; summary: string; content: string }
