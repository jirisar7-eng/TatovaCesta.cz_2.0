import {
  Compass,
  Scale,
  Calendar,
  FileText,
  BookOpen,
  Sparkles,
  Shield,
  Users,
  HeartHandshake,
  ArrowRight,
  Gavel,
  Home,
  Phone,
  FolderOpen,
  Brain,
  Heart,
  Eye,
  Lightbulb,
} from 'lucide-react';

// Helper to safely resolve Lucide icons by string name
export function getIconComponent(iconName?: string) {
  if (!iconName) return Compass;
  const normalized = iconName.trim().toLowerCase();
  switch (normalized) {
    case 'compass': return Compass;
    case 'scale': return Scale;
    case 'calendar': return Calendar;
    case 'filetext':
    case 'file-text': return FileText;
    case 'bookopen':
    case 'book-open': return BookOpen;
    case 'sparkles': return Sparkles;
    case 'shield': return Shield;
    case 'users': return Users;
    case 'hearthandshake':
    case 'heart-handshake': return HeartHandshake;
    case 'arrowright':
    case 'arrow-right': return ArrowRight;
    case 'gavel': return Gavel;
    case 'home': return Home;
    case 'phone': return Phone;
    case 'folderopen':
    case 'folder-open': return FolderOpen;
    case 'brain': return Brain;
    case 'heart': return Heart;
    case 'eye': return Eye;
    case 'lightbulb': return Lightbulb;
    default: return Compass;
  }
}
