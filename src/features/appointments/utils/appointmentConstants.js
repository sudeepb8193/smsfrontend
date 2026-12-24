import {
  AlertCircle,
  Ban,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Globe,
  Phone,
  PlayCircle,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';

export const APPOINTMENT_STATUS_META = {
  pending: {
    label: 'Pending',
    variant: 'warning',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    variant: 'success',
    icon: CheckCircle2,
  },
  checked_in: {
    label: 'Checked In',
    variant: 'info',
    icon: UserCheck,
  },
  in_progress: {
    label: 'In Progress',
    variant: 'brand',
    icon: PlayCircle,
  },
  completed: {
    label: 'Completed',
    variant: 'primary',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    variant: 'danger',
    icon: XCircle,
  },
  no_show: {
    label: 'No-Show',
    variant: 'neutral',
    icon: UserX,
  },
};

export const APPOINTMENT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No-Show' },
];

export const LINE_ITEM_STATUS_META = {
  scheduled: { label: 'Scheduled', variant: 'neutral' },
  in_progress: { label: 'In Progress', variant: 'brand' },
  completed: { label: 'Completed', variant: 'success' },
  skipped: { label: 'Skipped', variant: 'warning' },
};

export const BOOKING_SOURCE_META = {
  online_portal: {
    label: 'Online Portal',
    variant: 'info',
    icon: Globe,
    accentClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  walk_in: {
    label: 'Walk-In',
    variant: 'success',
    icon: UserCheck,
    accentClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  phone: {
    label: 'Phone',
    variant: 'warning',
    icon: Phone,
    accentClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  staff_booked: {
    label: 'Staff Booked',
    variant: 'neutral',
    icon: CalendarPlus,
    accentClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/25',
  },
};

export const BOOKING_SOURCE_OPTIONS = [
  { value: 'staff_booked', label: 'Staff Booked' },
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'phone', label: 'Phone Call' },
  { value: 'online_portal', label: 'Online Portal' },
];

export const STAFF_BOOKING_SOURCE_OPTIONS = [
  { value: 'staff_booked', label: 'Staff Booked' },
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'phone', label: 'Phone Call' },
];

export const CANCELLATION_REASON_OPTIONS = [
  { value: 'customer_request', label: 'Customer Request' },
  { value: 'staff_unavailable', label: 'Staff Unavailable' },
  { value: 'duplicate_booking', label: 'Duplicate Booking' },
  { value: 'other', label: 'Other' },
];

export function formatMoney(amount, currencyCode = 'INR') {
  const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode || 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currencyCode || 'INR'} ${num.toFixed(2)}`;
  }
}

export function formatDurationLabel(minutes) {
  const mins = Number(minutes) || 0;
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).slice(0, 10));
  const d = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTimeStamp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function extractAppointmentErrMsg(err, fallback = 'Operation failed') {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

export const TERMINAL_APPOINTMENT_STATUSES = ['completed', 'cancelled', 'no_show'];
export const EDITABLE_APPOINTMENT_STATUSES = ['pending', 'confirmed', 'checked_in'];
export { AlertCircle, Ban };
