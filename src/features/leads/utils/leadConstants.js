import {
  Globe,
  Share2,
  Phone,
  Footprints,
  UserPlus,
  Sparkles,
  Mail,
  MessageSquare,
  MessageCircle,
  Users,
} from 'lucide-react';

export const LEAD_STATUS_META = {
  new: {
    id: 'new',
    label: 'New',
    variant: 'primary',
    columnAccent: 'border-t-primary-500',
    dotClass: 'bg-primary-500',
  },
  contacted: {
    id: 'contacted',
    label: 'Contacted',
    variant: 'info',
    columnAccent: 'border-t-blue-500',
    dotClass: 'bg-blue-500',
  },
  qualified: {
    id: 'qualified',
    label: 'Qualified',
    variant: 'warning',
    columnAccent: 'border-t-amber-500',
    dotClass: 'bg-amber-500',
  },
  converted: {
    id: 'converted',
    label: 'Converted',
    variant: 'success',
    columnAccent: 'border-t-emerald-500',
    dotClass: 'bg-emerald-500',
  },
  lost: {
    id: 'lost',
    label: 'Lost',
    variant: 'danger',
    columnAccent: 'border-t-rose-500',
    dotClass: 'bg-rose-500',
  },
};

export const LEAD_STATUS_ORDER = [
  'new',
  'contacted',
  'qualified',
  'converted',
  'lost',
];

export const LEAD_SOURCE_OPTIONS = [
  { value: 'website', label: 'Website', icon: Globe },
  { value: 'social_media', label: 'Social Media', icon: Share2 },
  { value: 'phone', label: 'Phone', icon: Phone },
  { value: 'walk_in', label: 'Walk-in', icon: Footprints },
  { value: 'referral', label: 'Referral', icon: UserPlus },
  { value: 'other', label: 'Other', icon: Sparkles },
];

export const LEAD_SOURCE_MAP = Object.fromEntries(
  LEAD_SOURCE_OPTIONS.map((opt) => [opt.value, opt]),
);

export const FOLLOWUP_TYPE_OPTIONS = [
  { value: 'call', label: 'Call', icon: Phone },
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'sms', label: 'SMS', icon: MessageSquare },
  { value: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { value: 'in_person', label: 'In-Person', icon: Users },
  { value: 'other', label: 'Other', icon: Sparkles },
];

export const FOLLOWUP_TYPE_MAP = Object.fromEntries(
  FOLLOWUP_TYPE_OPTIONS.map((opt) => [opt.value, opt]),
);

export const FOLLOWUP_OUTCOME_OPTIONS = [
  { value: 'no_answer', label: 'No Answer', variant: 'neutral' },
  { value: 'interested', label: 'Interested', variant: 'info' },
  { value: 'not_interested', label: 'Not Interested', variant: 'danger' },
  { value: 'callback_requested', label: 'Callback Requested', variant: 'warning' },
  { value: 'converted', label: 'Converted', variant: 'success' },
  { value: 'other', label: 'Other', variant: 'neutral' },
];

export const FOLLOWUP_OUTCOME_MAP = Object.fromEntries(
  FOLLOWUP_OUTCOME_OPTIONS.map((opt) => [opt.value, opt]),
);

export const LOST_REASON_OPTIONS = [
  { value: 'price', label: 'Price' },
  { value: 'timing', label: 'Timing' },
  { value: 'chose_competitor', label: 'Chose Competitor' },
  { value: 'unresponsive', label: 'Unresponsive' },
  { value: 'other', label: 'Other' },
];

export const LOST_REASON_MAP = Object.fromEntries(
  LOST_REASON_OPTIONS.map((opt) => [opt.value, opt]),
);

export function extractLeadErrMsg(err, fallback = 'Operation failed') {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

export function formatLeadDateTime(value, timezone) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || undefined,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function getStaffInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
