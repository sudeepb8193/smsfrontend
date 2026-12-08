export const RESOURCE_CATEGORY_OPTIONS = [
  { value: 'room', label: 'Room' },
  { value: 'chair', label: 'Chair' },
  { value: 'bed', label: 'Bed' },
  { value: 'makeup_station', label: 'Makeup Station' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'other', label: 'Other' },
];

export const RESOURCE_CATEGORY_LABELS = {
  room: 'Room',
  chair: 'Chair',
  bed: 'Bed',
  makeup_station: 'Makeup Station',
  equipment: 'Equipment',
  other: 'Other',
};

export const RESOURCE_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'under_maintenance', label: 'Under Maintenance' },
  { value: 'retired', label: 'Retired' },
];

export const RESOURCE_STATUS_META = {
  active: { label: 'Active', variant: 'success' },
  under_maintenance: { label: 'Under Maintenance', variant: 'warning' },
  retired: { label: 'Retired', variant: 'danger' },
};

export const BLOCK_REASON_OPTIONS = [
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'private_booking', label: 'Private Booking' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'other', label: 'Other' },
];

export const BLOCK_REASON_META = {
  maintenance: {
    label: 'Maintenance',
    variant: 'warning',
    pillClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  private_booking: {
    label: 'Private Booking',
    variant: 'primary',
    pillClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  },
  cleaning: {
    label: 'Cleaning',
    variant: 'secondary',
    pillClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  },
  other: {
    label: 'Other',
    variant: 'neutral',
    pillClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  },
};

export const MAINTENANCE_TYPE_OPTIONS = [
  { value: 'scheduled', label: 'Scheduled Servicing' },
  { value: 'breakdown', label: 'Breakdown / Failure' },
  { value: 'inspection', label: 'Routine Inspection' },
];

export const MAINTENANCE_TYPE_META = {
  scheduled: { label: 'Scheduled', variant: 'secondary' },
  breakdown: { label: 'Breakdown', variant: 'danger' },
  inspection: { label: 'Inspection', variant: 'primary' },
};

export const MAINTENANCE_STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export const MAINTENANCE_STATUS_META = {
  open: { label: 'Open', variant: 'warning' },
  in_progress: { label: 'In Progress', variant: 'primary' },
  completed: { label: 'Completed', variant: 'success' },
};

export function formatTime12(timeStr) {
  if (!timeStr) return '';
  const [hStr, mStr] = String(timeStr).split(':');
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr || '0', 10);
  if (Number.isNaN(h)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatDateNice(dateStr) {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr));
  const d = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = String(timeStr).split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export function minutesToTime24(minutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Keeps digits 0-9 only for integer fields.
 */
export function sanitizeIntegerInput(value) {
  return String(value ?? '').replace(/[^0-9]/g, '');
}

/**
 * Keeps digits and at most one decimal point with up to 2 decimal places.
 */
export function sanitizeDecimalInput(value) {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

/**
 * Shared diagonal-hatch visual treatment matching Module 07 blocked time slots.
 */
export const DIAGONAL_HATCH_STYLE = {
  backgroundImage:
    'repeating-linear-gradient(135deg, rgba(244, 63, 94, 0.14) 0px, rgba(244, 63, 94, 0.14) 6px, rgba(244, 63, 94, 0.04) 6px, rgba(244, 63, 94, 0.04) 12px)',
};
