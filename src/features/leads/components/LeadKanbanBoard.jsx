import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Eye,
  Mail,
  Phone,
  RotateCcw,
  Scissors,
  UserCheck,
  XCircle,
} from 'lucide-react';
import Badge from '../../../components/shared/Badge';
import { ResourceActionMenu } from '../../resources/components/ResourceActionMenu';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from './LeadBadges';
import {
  LEAD_STATUS_META,
  LEAD_STATUS_ORDER,
  formatLeadDateTime,
} from '../utils/leadConstants';

export default function LeadKanbanBoard({
  columns = {},
  permissions = {},
  timezone,
  onStatusTransition,
  onAssign,
  onLogFollowUp,
  onConvert,
  onMarkLost,
  onReopen,
}) {
  const navigate = useNavigate();
  const [draggedLead, setDraggedLead] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const handleDragStart = (e, lead) => {
    if (lead.status === 'converted') {
      e.preventDefault();
      return;
    }
    setDraggedLead(lead);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', lead.id);
  };

  const handleDropOnColumn = (e, targetStatus) => {
    e.preventDefault();
    setDragOverCol(null);
    if (!draggedLead || draggedLead.status === targetStatus) {
      setDraggedLead(null);
      return;
    }

    const lead = draggedLead;
    setDraggedLead(null);

    if (lead.status === 'converted') return;

    if (lead.status === 'lost' && targetStatus === 'contacted') {
      if (permissions.canReopen) onReopen?.(lead);
      return;
    }
    if (targetStatus === 'lost') {
      if (permissions.canMarkLost) onMarkLost?.(lead);
      return;
    }
    if (targetStatus === 'converted') {
      if (permissions.canConvert) onConvert?.(lead);
      return;
    }
    if (permissions.canUpdate) {
      onStatusTransition?.(lead, targetStatus);
    }
  };

  return (
    <div
      data-testid="leads-kanban-board"
      className="flex gap-4 overflow-x-auto pb-4 snap-x"
    >
      {LEAD_STATUS_ORDER.map((statusKey) => {
        const meta = LEAD_STATUS_META[statusKey];
        const colData = columns[statusKey] || { totalCount: 0, items: [] };
        const items = colData.items || [];
        const isDragTarget = dragOverCol === statusKey;

        return (
          <div
            key={statusKey}
            data-testid={`kanban-column-${statusKey}`}
            onDragOver={(e) => {
              if (draggedLead && draggedLead.status !== statusKey) {
                e.preventDefault();
                setDragOverCol(statusKey);
              }
            }}
            onDragLeave={() => {
              if (dragOverCol === statusKey) setDragOverCol(null);
            }}
            onDrop={(e) => handleDropOnColumn(e, statusKey)}
            className={`flex-shrink-0 w-[300px] sm:w-[320px] rounded-2xl bg-[var(--bg-input)] border ${
              isDragTarget
                ? 'border-primary-500 ring-2 ring-primary-500/20'
                : 'border-[var(--border-color)]'
            } border-t-4 ${meta.columnAccent} flex flex-col max-h-[72vh] snap-start transition-all`}
          >
            {/* Column Header */}
            <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${meta.dotClass}`} />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {meta.label}
                </h3>
              </div>
              <Badge variant={meta.variant} size="small">
                {colData.totalCount ?? items.length}
              </Badge>
            </div>

            {/* Cards */}
            <div className="p-3 space-y-3 overflow-y-auto flex-1">
              {items.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-color)] rounded-xl">
                  No {meta.label.toLowerCase()} leads
                </div>
              ) : (
                items.map((lead) => {
                  const isTerminal =
                    lead.status === 'converted' || lead.status === 'lost';
                  const canDrag = lead.status !== 'converted';

                  const nextStage =
                    lead.status === 'new'
                      ? 'contacted'
                      : lead.status === 'contacted'
                      ? 'qualified'
                      : null;

                  return (
                    <div
                      key={lead.id}
                      data-testid={`kanban-card-${lead.id}`}
                      draggable={canDrag}
                      onDragStart={(e) => handleDragStart(e, lead)}
                      onDragEnd={() => {
                        setDraggedLead(null);
                        setDragOverCol(null);
                      }}
                      className={`p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm hover:border-primary-500/50 transition-all space-y-2.5 ${
                        canDrag ? 'cursor-grab active:cursor-grabbing' : ''
                      }`}
                    >
                      {/* Top row: Name & Source */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/leads/${lead.id}`}
                            className="text-sm font-bold text-[var(--text-primary)] hover:text-primary-500 transition-colors block truncate"
                          >
                            {lead.fullName}
                          </Link>
                          <div className="mt-1">
                            <LeadStatusBadge status={lead.status} />
                          </div>
                        </div>
                        <LeadSourceBadge
                          source={lead.leadSource}
                          sourceDetail={lead.sourceDetail}
                        />
                      </div>

                      <LeadAttentionBadges
                        needsContactInfo={lead.needsContactInfo}
                        contactValidationNote={lead.contactValidationNote}
                        needsReassignment={lead.needsReassignment}
                      />

                      {/* Contact & Branch & Service */}
                      <div className="space-y-1 text-xs text-[var(--text-muted)]">
                        {lead.phoneNumber && (
                          <p className="flex items-center gap-1.5 truncate">
                            <Phone className="w-3.5 h-3.5 shrink-0 text-primary-500" />
                            <span>
                              {lead.phoneCountryCode || ''} {lead.phoneNumber}
                            </span>
                          </p>
                        )}
                        {lead.email && (
                          <p className="flex items-center gap-1.5 truncate">
                            <Mail className="w-3.5 h-3.5 shrink-0 text-primary-500" />
                            <span className="truncate">{lead.email}</span>
                          </p>
                        )}
                        {lead.interestedService && (
                          <p className="flex items-center gap-1.5 truncate text-[var(--text-secondary)]">
                            <Scissors className="w-3.5 h-3.5 shrink-0 text-primary-500" />
                            <span className="truncate">
                              {lead.interestedService.name}
                            </span>
                          </p>
                        )}
                        {lead.branch && (
                          <p className="flex items-center gap-1.5 truncate">
                            <Building2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{lead.branch.name}</span>
                          </p>
                        )}
                      </div>

                      {/* Next follow-up indicator */}
                      {lead.nextFollowUpAt && !isTerminal && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          <CalendarClock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">
                            Next: {formatLeadDateTime(lead.nextFollowUpAt, timezone)}
                          </span>
                        </div>
                      )}

                      {/* Assignee & Action Menu */}
                      <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between gap-2">
                        <StaffAssigneeAvatar
                          staff={lead.activeAssignment?.staff}
                        />

                        <ResourceActionMenu
                          ariaLabel={`Actions for ${lead.fullName}`}
                          items={[
                            {
                              label: 'View Details',
                              icon: Eye,
                              onClick: () => navigate(`/leads/${lead.id}`),
                            },
                            !isTerminal && permissions.canAssign
                              ? {
                                  label: 'Assign / Reassign',
                                  icon: UserCheck,
                                  onClick: () => onAssign?.(lead),
                                }
                              : null,
                            !isTerminal && permissions.canFollowUp
                              ? {
                                  label: 'Log Follow-up',
                                  icon: CalendarClock,
                                  onClick: () => onLogFollowUp?.(lead),
                                }
                              : null,
                            nextStage && permissions.canUpdate
                              ? {
                                  label: `Move to ${LEAD_STATUS_META[nextStage].label}`,
                                  icon: ArrowRight,
                                  onClick: () =>
                                    onStatusTransition?.(lead, nextStage),
                                }
                              : null,
                            !isTerminal && permissions.canConvert
                              ? {
                                  label: 'Convert to Customer',
                                  icon: CheckCircle2,
                                  onClick: () => onConvert?.(lead),
                                }
                              : null,
                            lead.status === 'lost' && permissions.canReopen
                              ? {
                                  label: 'Reopen Lead',
                                  icon: RotateCcw,
                                  onClick: () => onReopen?.(lead),
                                }
                              : null,
                            lead.status === 'converted' &&
                            lead.convertedCustomerId
                              ? {
                                  label: 'Open Customer Profile',
                                  icon: ExternalLink,
                                  onClick: () =>
                                    navigate(
                                      `/customers/${lead.convertedCustomerId}`
                                    ),
                                }
                              : null,
                            !isTerminal && permissions.canMarkLost
                              ? {
                                  label: 'Mark as Lost',
                                  icon: XCircle,
                                  danger: true,
                                  onClick: () => onMarkLost?.(lead),
                                }
                              : null,
                          ]}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
