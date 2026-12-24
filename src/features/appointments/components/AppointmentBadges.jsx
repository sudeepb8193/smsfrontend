import { AlertTriangle, Clock } from 'lucide-react';
import Badge from '../../../components/shared/Badge';
import {
  APPOINTMENT_STATUS_META,
  BOOKING_SOURCE_META,
  LINE_ITEM_STATUS_META,
} from '../utils/appointmentConstants';

export function AppointmentStatusBadge({ status, size = 'medium' }) {
  const meta = APPOINTMENT_STATUS_META[status] || {
    label: status || 'Unknown',
    variant: 'neutral',
    icon: Clock,
  };
  const Icon = meta.icon;
  return (
    <Badge variant={meta.variant} size={size}>
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{meta.label}</span>
    </Badge>
  );
}

export function BookingSourceBadge({ source, size = 'small' }) {
  const meta = BOOKING_SOURCE_META[source] || {
    label: source || 'Unknown',
    variant: 'neutral',
    icon: null,
  };
  const Icon = meta.icon;
  return (
    <Badge variant={meta.variant} size={size} className={meta.accentClass || ''}>
      {Icon && <Icon className="w-3 h-3 shrink-0" />}
      <span>{meta.label}</span>
    </Badge>
  );
}

export function ServiceLineStatusBadge({ status, size = 'small' }) {
  const meta = LINE_ITEM_STATUS_META[status] || {
    label: status || 'Scheduled',
    variant: 'neutral',
  };
  return (
    <Badge variant={meta.variant} size={size}>
      {meta.label}
    </Badge>
  );
}

export function NoShowRiskBadge({ risk, size = 'small' }) {
  if (!risk?.hasNoShowRisk) return null;
  return (
    <Badge variant="danger" size={size} title={`${risk.recentNoShowCount} no-shows in the last ${risk.windowDays} days`}>
      <AlertTriangle className="w-3 h-3 shrink-0" />
      <span>No-Show Risk ({risk.recentNoShowCount})</span>
    </Badge>
  );
}
