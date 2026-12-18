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
  email: string;
  role: string;
  avatar?: string;
  createdAt: string;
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
