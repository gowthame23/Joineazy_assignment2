import { Circle, Clock, CheckCircle2, AlertTriangle, Timer, User, Users } from 'lucide-react';

export const STATUS_CONFIG = {
  not_started: {
    label: 'Not started',
    icon: Circle,
    classes: 'bg-status-notstarted-bg text-status-notstarted-fg border-slate-200',
    colorHex: '#475569',
  },
  submitted: {
    label: 'Awaiting acknowledgment',
    icon: Clock,
    classes: 'bg-status-submitted-bg text-status-submitted-fg border-amber-200',
    colorHex: '#B45309',
  },
  acknowledged: {
    label: 'Acknowledged',
    icon: CheckCircle2,
    classes: 'bg-status-acknowledged-bg text-status-acknowledged-fg border-emerald-200',
    colorHex: '#15803D',
  },
  overdue: {
    label: 'Overdue',
    icon: AlertTriangle,
    classes: 'bg-status-overdue-bg text-status-overdue-fg border-rose-200',
    colorHex: '#B91C1C',
  },
  late: {
    label: 'Late',
    icon: Timer,
    classes: 'bg-status-late-bg text-status-late-fg border-orange-200',
    colorHex: '#C2410C',
  },
};

export const TYPE_TAGS = {
  individual: {
    label: 'Individual',
    icon: User,
    classes: 'bg-primary-tint text-primary border-primary/20',
  },
  group: {
    label: 'Group',
    icon: Users,
    classes: 'bg-accent-tint text-accent border-accent/20',
  },
};

export const COURSE_COLORS = [
  '#4F46E5',
  '#0D9488',
  '#DB2777',
  '#EA580C',
  '#7C3AED',
  '#0284C7',
];
