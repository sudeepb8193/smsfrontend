import { AlertTriangle, UserX } from 'lucide-react';
import Badge from '../../../components/shared/Badge';
import Tooltip from '../../../components/shared/Tooltip';
import {
  LEAD_SOURCE_MAP,
  LEAD_STATUS_META,
  getStaffInitials,
} from '../utils/leadConstants';

export function LeadStatusBadge({ status, size = 'small' }) {
  const meta = LEAD_STATUS_META[status] || {
    label: status || 'Unknown',
    variant: 'neutral',
  };
  return (
    <Badge variant={meta.variant} size={size}>
      {meta.label}
    </Badge>
  );
}

export function LeadSourceBadge({ source, sourceDetail, size = 'small' }) {
  const meta = LEAD_SOURCE_MAP[source] || {
    label: source || 'Other',
    icon: null,
  };
  const Icon = meta.icon;
  const content = (
    <Badge variant="neutral" size={size} className="max-w-[160px]">
      {Icon && <Icon className="w-3 h-3 shrink-0 text-primary-500" />}
      <span className="truncate">{meta.label}</span>
    </Badge>
  );

  if (sourceDetail) {
    return (
      <Tooltip content={`Source detail: ${sourceDetail}`} position="top">
        <span className="inline-flex">{content}</span>
      </Tooltip>
    );
  }
  return content;
}

export function LeadAttentionBadges({
  needsContactInfo,
  contactValidationNote,
  needsReassignment,
}) {
  if (!needsContactInfo && !needsReassignment) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {needsContactInfo && (
        <Tooltip
          content={
            contactValidationNote ||
            'External submission had missing or malformed contact info'
          }
          position="top"
        >
          <Badge variant="warning" size="small">
            <AlertTriangle className="w-3 h-3 shrink-0" />
            Needs contact info
          </Badge>
        </Tooltip>
      )}
      {needsReassignment && (
        <Tooltip
          content="Previously assigned employee was deactivated or terminated — please reassign"
          position="top"
        >
          <Badge variant="danger" size="small">
            <UserX className="w-3 h-3 shrink-0" />
            Needs reassignment
          </Badge>
        </Tooltip>
      )}
    </div>
  );
}

export function StaffAssigneeAvatar({ staff, size = 'sm', showRole = false }) {
  if (!staff) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] italic">
        <span className="w-6 h-6 rounded-full bg-[var(--bg-input)] border border-dashed border-[var(--border-color)] flex items-center justify-center text-[10px]">
          —
        </span>
        Unassigned
      </span>
    );
  }

  const dim = size === 'md' ? 'w-8 h-8 text-xs' : 'w-6 h-6 text-[10px]';

  return (
    <div className="inline-flex items-center gap-2 min-w-0">
      {staff.profilePhotoUrl ? (
        <img
          src={staff.profilePhotoUrl}
          alt={staff.fullName}
          className={`${dim} rounded-full object-cover border border-[var(--border-color)] shrink-0`}
        />
      ) : (
        <div
          className={`${dim} rounded-full bg-primary-500/15 text-primary-500 font-bold flex items-center justify-center border border-primary-500/20 shrink-0`}
        >
          {getStaffInitials(staff.fullName)}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
          {staff.fullName}
        </p>
        {showRole && staff.employeeCode && (
          <p className="text-[10px] text-[var(--text-muted)] truncate">
            {staff.employeeCode}
          </p>
        )}
      </div>
    </div>
  );
}
