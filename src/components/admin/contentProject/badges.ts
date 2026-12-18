import { CheckCircle2, Clock, Calendar, Lightbulb, AlertTriangle, Archive } from 'lucide-react';
import type { ProjectTaskStatus, ProjectTaskPriority } from '../../../types/projectControl';

export const getStatusBadge = (status: ProjectTaskStatus) => {
  switch (status) {
    case 'DONE':
      return {
        label: 'HOTOVO',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: CheckCircle2,
      };
    case 'IN_PROGRESS':
      return {
        label: 'ROZPRACOVÁNO',
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        icon: Clock,
      };
    case 'PLANNED':
      return {
        label: 'PLÁNOVÁNO',
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: Calendar,
      };
    case 'IDEA':
      return {
        label: 'NÁPAD',
        bg: 'bg-purple-50 text-purple-700 border-purple-200',
        icon: Lightbulb,
      };
    case 'BLOCKED':
      return {
        label: 'BLOKOVÁNO',
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        icon: AlertTriangle,
      };
    case 'ARCHIVED':
      return {
        label: 'ARCHIV',
        bg: 'bg-slate-100 text-slate-600 border-slate-200',
        icon: Archive,
      };
  }
};

export const getPriorityBadge = (priority: ProjectTaskPriority) => {
  switch (priority) {
    case 'P0_CRITICAL':
      return { label: 'P0 KRITICKÁ', color: 'bg-rose-600 text-white' };
    case 'P1_HIGH':
      return { label: 'P1 VYSOKÁ', color: 'bg-orange-500 text-white' };
    case 'P2_MEDIUM':
      return { label: 'P2 STŘEDNÍ', color: 'bg-blue-600 text-white' };
    case 'P3_LOW':
      return { label: 'P3 NÍZKÁ', color: 'bg-slate-500 text-white' };
    case 'INFO':
      return { label: 'INFO', color: 'bg-slate-400 text-white' };
  }
};
