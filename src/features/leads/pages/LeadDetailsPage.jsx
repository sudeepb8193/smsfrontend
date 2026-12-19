import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit,
  ExternalLink,
  History,
  Mail,
  Phone,
  RotateCcw,
  Scissors,
  Trash2,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import Skeleton from '../../../components/shared/Skeleton';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { useAuth } from '../../auth/hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import { useLeadDetail, useLeadMutations } from '../hooks/useLeads';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from '../components/LeadBadges';
import QuickCaptureLeadModal from '../components/QuickCaptureLeadModal';
import AssignLeadModal from '../components/AssignLeadModal';
import LogFollowUpModal from '../components/LogFollowUpModal';
import ConvertLeadModal from '../components/ConvertLeadModal';
import MarkLostModal from '../components/MarkLostModal';
import ReopenLeadModal from '../components/ReopenLeadModal';
import {
  FOLLOWUP_OUTCOME_MAP,
  FOLLOWUP_TYPE_MAP,
  LEAD_STATUS_META,
  LOST_REASON_MAP,
  formatLeadDateTime,
} from '../utils/leadConstants';

export default function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { can } = usePermission();
  const orgId = user?.organizationId;

  const [activeTab, setActiveTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);

  const detailQuery = useLeadDetail(id, orgId);
  const { transitionStatus, deleteLead } = useLeadMutations(orgId);

  const permissions = useMemo(
    () => ({
      canUpdate: can('leads.update'),
      canDelete: can('leads.delete'),
      canAssign: can('leads.assign'),
      canFollowUp: can('leads.followup'),
      canConvert: can('leads.convert'),
      canMarkLost: can('leads.mark_lost') || can('leads.update'),
      canReopen: can('leads.reopen') || can('leads.update'),
    }),
    [can],
  );

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          icon={ArrowLeft}
          onClick={() => navigate('/leads/all')}
        >
          Back to Leads
        </Button>
        <ErrorMessage
          message={
            detailQuery.error?.message ||
            'Unable to load lead details or access denied.'
          }
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const lead = detailQuery.data;
  const isConverted = lead.status === 'converted';
  const isLost = lead.status === 'lost';
  const isTerminal = isConverted || isLost;
  const followUps = lead.leadFollowUps || [];
  const assignments = lead.leadAssignments || [];
  const statusLogs = lead.leadStatusLogs || [];
  const permittedTransitions = lead.permittedTransitions || [];
  const customerMatches = [
    ...(lead.customerMatches?.exactMatches || []),
    ...(lead.customerMatches?.fuzzyPhoneWarnings || []),
  ];

  const tabs = [
    { id: 'overview', label: 'Overview & Contact' },
    {
      id: 'followups',
      label: 'Follow-up Timeline',
      count: followUps.length,
    },
    {
      id: 'assignments',
      label: 'Assignment History',
      count: assignments.length,
    },
    {
      id: 'status-history',
      label: 'Status History',
      count: statusLogs.length,
    },
  ];

  const handleArchive = async () => {
    try {
      await deleteLead.mutateAsync(lead.id);
      setArchiveConfirmOpen(false);
      navigate('/leads/all');
    } catch {
      // toast handled
    }
  };

  return (
    <div className="space-y-6" data-testid="lead-detail-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          icon={ArrowLeft}
          onClick={() => navigate('/leads/all')}
        >
          Back to Leads
        </Button>
      </div>

      {/* Attention Banners */}
      {lead.needsContactInfo && (
        <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/40 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                Needs Contact Info
              </p>
              <p className="text-xs text-[var(--text-primary)] mt-0.5">
                {lead.contactValidationNote ||
                  'External lead submission had missing or malformed phone/email. Please update contact details.'}
              </p>
            </div>
          </div>
          {!isConverted && permissions.canUpdate && (
            <Button
              size="sm"
              variant="outline"
              icon={Edit}
              onClick={() => setEditOpen(true)}
            >
              Complete Info
            </Button>
          )}
        </div>
      )}

      {lead.needsReassignment && !isTerminal && (
        <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-500/40 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <UserX className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-500">
                Reassignment Required
              </p>
              <p className="text-xs text-[var(--text-primary)] mt-0.5">
                The previously assigned employee was deactivated or terminated.
                Please assign a new owner to avoid missed follow-ups.
              </p>
            </div>
          </div>
          {permissions.canAssign && (
            <Button
              size="sm"
              variant="danger"
              icon={UserCheck}
              onClick={() => setAssignOpen(true)}
            >
              Reassign Now
            </Button>
          )}
        </div>
      )}

      {!isConverted && customerMatches.length > 0 && (
        <div
          data-testid="detail-existing-customer-match"
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                Likely Existing Customer Match
              </p>
              <p className="text-[var(--text-muted)] mt-0.5">
                Matches{' '}
                <strong className="text-[var(--text-primary)]">
                  {customerMatches[0].fullName}
                </strong>{' '}
                ({customerMatches[0].customerCode}). Link during conversion
                instead of creating a duplicate customer.
              </p>
            </div>
          </div>
          <Link to={`/customers/${customerMatches[0].id}`}>
            <Button size="sm" variant="outline" icon={ExternalLink}>
              View Customer Profile
            </Button>
          </Link>
        </div>
      )}

      {/* Hero Header Card */}
      <Card>
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex items-start gap-4 flex-1 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-primary-500/15 border border-primary-500/30 flex items-center justify-center text-primary-500 font-extrabold text-lg shrink-0">
                {(lead.fullName || 'L')
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase() || '')
                  .join('') || 'L'}
              </div>

              <div className="space-y-2.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight break-words">
                    {lead.fullName}
                  </h1>
                  <LeadStatusBadge status={lead.status} size="medium" />
                  <LeadSourceBadge
                    source={lead.leadSource}
                    sourceDetail={lead.sourceDetail}
                    size="medium"
                  />
                </div>

                <LeadAttentionBadges
                  needsContactInfo={lead.needsContactInfo}
                  contactValidationNote={lead.contactValidationNote}
                  needsReassignment={lead.needsReassignment}
                />

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
                  {lead.phoneNumber && (
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)] font-medium whitespace-nowrap">
                      <Phone className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                      {lead.phoneCountryCode || ''} {lead.phoneNumber}
                    </span>
                  )}
                  {lead.email && (
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)] font-medium">
                      <Mail className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                      <span className="break-all">{lead.email}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{lead.branch?.name || 'Organization-wide'}</span>
                  </span>
                  {lead.interestedService && (
                    <span className="inline-flex items-center gap-1.5">
                      <Scissors className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                      <span>{lead.interestedService.name}</span>
                    </span>
                  )}
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  <span className="text-xs text-[var(--text-muted)]">
                    Assigned to:
                  </span>
                  <StaffAssigneeAvatar
                    staff={lead.activeAssignment?.staff}
                    size="md"
                    showRole
                  />
                  {lead.activeAssignment?.isCrossBranch && (
                    <Badge variant="warning" size="small">
                      Cross-branch assignment
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {lead.createdAt && (
              <div className="shrink-0 text-left md:text-right text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-color)]">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  Captured {formatLeadDateTime(lead.createdAt)}
                </span>
              </div>
            )}
          </div>

          {/* Dedicated Full-Width Action Bar */}
          <div className="pt-4 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {!isTerminal && permissions.canFollowUp && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={CalendarClock}
                  onClick={() => setFollowUpOpen(true)}
                >
                  Log Follow-up
                </Button>
              )}
              {!isTerminal && permissions.canConvert && (
                <Button
                  size="sm"
                  variant="success"
                  icon={CheckCircle2}
                  onClick={() => setConvertOpen(true)}
                >
                  Convert to Customer
                </Button>
              )}
              {!isTerminal &&
                permissions.canUpdate &&
                permittedTransitions.map((nextStatus) => (
                  <Button
                    key={nextStatus}
                    size="sm"
                    variant="outline"
                    icon={ArrowRight}
                    loading={transitionStatus.isPending}
                    onClick={() =>
                      transitionStatus.mutate({
                        id: lead.id,
                        toStatus: nextStatus,
                      })
                    }
                  >
                    Move to {LEAD_STATUS_META[nextStatus]?.label || nextStatus}
                  </Button>
                ))}
              {isLost && permissions.canReopen && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={RotateCcw}
                  onClick={() => setReopenOpen(true)}
                >
                  Reopen Lead
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isTerminal && permissions.canAssign && (
                <Button
                  size="sm"
                  variant="outline"
                  icon={UserCheck}
                  onClick={() => setAssignOpen(true)}
                >
                  {lead.activeAssignment ? 'Reassign' : 'Assign'}
                </Button>
              )}
              {!isConverted && permissions.canUpdate && (
                <Button
                  size="sm"
                  variant="outline"
                  icon={Edit}
                  onClick={() => setEditOpen(true)}
                >
                  Edit
                </Button>
              )}
              {!isTerminal && permissions.canMarkLost && (
                <Button
                  size="sm"
                  variant="danger"
                  icon={XCircle}
                  onClick={() => setLostOpen(true)}
                >
                  Mark as Lost
                </Button>
              )}
              {!isConverted && permissions.canDelete && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  onClick={() => setArchiveConfirmOpen(true)}
                  className="text-rose-500 hover:bg-rose-500/10"
                >
                  Archive
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Conversion Banner (when Converted) */}
      {isConverted && lead.conversion?.customer && (
        <div
          data-testid="lead-converted-banner"
          className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-sm font-bold text-emerald-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Converted to Customer ({lead.conversion.customer.customerCode})
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Converted on {formatLeadDateTime(lead.conversion.convertedAt)}
              {lead.conversion.convertedBy?.displayName
                ? ` by ${lead.conversion.convertedBy.displayName}`
                : ''}
              . Converted status is permanent.
            </p>
          </div>
          <Link to={`/customers/${lead.conversion.customer.id}`}>
            <Button variant="success" icon={ExternalLink}>
              Open Customer Profile
            </Button>
          </Link>
        </div>
      )}

      {/* Lost Reason Banner (when Lost) */}
      {isLost && lead.lostReason && (
        <div
          data-testid="lead-lost-banner"
          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1"
        >
          <p className="text-sm font-bold text-rose-500 flex items-center gap-2">
            <XCircle className="w-4 h-4" />
            Marked Lost —{' '}
            {LOST_REASON_MAP[lead.lostReason.category]?.label ||
              lead.lostReason.category}
          </p>
          {lead.lostReason.notes && (
            <p className="text-xs text-[var(--text-primary)]">
              {lead.lostReason.notes}
            </p>
          )}
          <p className="text-[11px] text-[var(--text-muted)]">
            Marked on {formatLeadDateTime(lead.lostReason.lostAt)}
            {lead.lostReason.lostBy?.displayName
              ? ` by ${lead.lostReason.lostBy.displayName}`
              : ''}
          </p>
        </div>
      )}

      {/* Tabs */}
      <UnderlineTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        showBorder
      />

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Contact & Source Details">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-[var(--text-muted)]">Full Name</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {lead.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Phone</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {lead.phoneNumber
                    ? `${lead.phoneCountryCode || ''} ${lead.phoneNumber}`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Email</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {lead.email || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Lead Source</dt>
                <dd className="mt-1">
                  <LeadSourceBadge
                    source={lead.leadSource}
                    sourceDetail={lead.sourceDetail}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Source Details</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {lead.sourceDetail || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Captured On</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {formatLeadDateTime(lead.createdAt)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Branch & Service Interest">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-[var(--text-muted)]">Branch</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {lead.branch?.name || 'Organization-wide'}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Interested Service</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {lead.interestedService?.name || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Captured By</dt>
                <dd className="font-semibold text-[var(--text-primary)] mt-0.5">
                  {lead.createdBy?.displayName || 'External Integration'}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Current Assignee</dt>
                <dd className="mt-1">
                  <StaffAssigneeAvatar
                    staff={lead.activeAssignment?.staff}
                    showRole
                  />
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {activeTab === 'followups' && (
        <Card
          title="Follow-up Activity Timeline"
          subtitle="Chronological history of calls, messages, and scheduled reminders"
          action={
            !isTerminal &&
            permissions.canFollowUp && (
              <Button
                size="sm"
                variant="primary"
                icon={CalendarClock}
                onClick={() => setFollowUpOpen(true)}
              >
                Log Follow-up
              </Button>
            )
          }
        >
          {followUps.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No follow-up activities logged yet.
            </p>
          ) : (
            <div className="space-y-4">
              {followUps.map((fu) => {
                const typeMeta = FOLLOWUP_TYPE_MAP[fu.followUpType] || {
                  label: fu.followUpType,
                  icon: Clock,
                };
                const outcomeMeta = fu.outcome
                  ? FOLLOWUP_OUTCOME_MAP[fu.outcome]
                  : null;
                const Icon = typeMeta.icon;

                return (
                  <div
                    key={fu.id}
                    className="p-4 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-primary-500/15 text-primary-500 flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {typeMeta.label}
                        </span>
                        {outcomeMeta && (
                          <Badge variant={outcomeMeta.variant} size="small">
                            {outcomeMeta.label}
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {formatLeadDateTime(fu.performedAt)} •{' '}
                        {fu.performedBy?.displayName || 'Staff'}
                      </span>
                    </div>

                    {fu.notes && (
                      <p className="text-xs text-[var(--text-primary)] whitespace-pre-line pl-9">
                        {fu.notes}
                      </p>
                    )}

                    {fu.nextFollowUpAt && (
                      <p className="text-[11px] text-amber-500 font-semibold flex items-center gap-1.5 pl-9">
                        <CalendarClock className="w-3.5 h-3.5" />
                        Next follow-up scheduled:{' '}
                        {formatLeadDateTime(fu.nextFollowUpAt)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'assignments' && (
        <Card
          title="Assignment History"
          subtitle="Active and historical staff ownership (audit-preserved)"
          action={
            !isTerminal &&
            permissions.canAssign && (
              <Button
                size="sm"
                variant="outline"
                icon={UserCheck}
                onClick={() => setAssignOpen(true)}
              >
                {lead.activeAssignment ? 'Reassign' : 'Assign'}
              </Button>
            )
          }
        >
          {assignments.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              This lead has not been assigned to any employee yet.
            </p>
          ) : (
            <div className="space-y-3">
              {assignments.map((a) => (
                <div
                  key={a.id}
                  className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <StaffAssigneeAvatar staff={a.staff} size="md" showRole />
                    <Badge
                      variant={a.isActive ? 'success' : 'neutral'}
                      size="small"
                    >
                      {a.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    {a.unassignedReason && (
                      <Badge variant="warning" size="small">
                        {a.unassignedReason.replace(/_/g, ' ')}
                      </Badge>
                    )}
                  </div>
                  <div className="text-right text-[11px] text-[var(--text-muted)]">
                    <p>
                      Assigned: {formatLeadDateTime(a.assignedAt)}
                      {a.assignedBy?.displayName
                        ? ` by ${a.assignedBy.displayName}`
                        : ''}
                    </p>
                    {a.unassignedAt && (
                      <p>Unassigned: {formatLeadDateTime(a.unassignedAt)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'status-history' && (
        <Card
          title="Pipeline Status Audit Trail"
          subtitle="Immutable record of every status transition, conversion, and loss reason"
        >
          {statusLogs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No status transitions recorded.
            </p>
          ) : (
            <div className="space-y-3">
              {statusLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <History className="w-3.5 h-3.5 text-primary-500" />
                      {log.fromStatus ? (
                        <>
                          <LeadStatusBadge status={log.fromStatus} />
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                        </>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Initial:
                        </span>
                      )}
                      <LeadStatusBadge status={log.toStatus} />
                      {log.lostReasonCategory && (
                        <Badge variant="danger" size="small">
                          Reason:{' '}
                          {LOST_REASON_MAP[log.lostReasonCategory]?.label ||
                            log.lostReasonCategory}
                        </Badge>
                      )}
                      {log.convertedCustomer && (
                        <Link
                          to={`/customers/${log.convertedCustomer.id}`}
                          className="inline-flex items-center gap-1 text-emerald-500 font-semibold hover:underline"
                        >
                          {log.convertedCustomer.fullName} (
                          {log.convertedCustomer.customerCode})
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                    {log.lostReasonNotes && (
                      <p className="text-xs text-[var(--text-muted)] pl-5">
                        {log.lostReasonNotes}
                      </p>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {formatLeadDateTime(log.changedAt)} •{' '}
                    {log.changedBy?.displayName || 'System'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Modals */}
      <QuickCaptureLeadModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        editingLead={lead}
        orgId={orgId}
      />

      <AssignLeadModal
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        lead={lead}
        orgId={orgId}
      />

      <LogFollowUpModal
        isOpen={followUpOpen}
        onClose={() => setFollowUpOpen(false)}
        lead={lead}
        orgId={orgId}
        onConversionRequested={() => {
          if (permissions.canConvert) setConvertOpen(true);
        }}
      />

      <ConvertLeadModal
        isOpen={convertOpen}
        onClose={() => setConvertOpen(false)}
        lead={lead}
        orgId={orgId}
      />

      <MarkLostModal
        isOpen={lostOpen}
        onClose={() => setLostOpen(false)}
        lead={lead}
        orgId={orgId}
      />

      <ReopenLeadModal
        isOpen={reopenOpen}
        onClose={() => setReopenOpen(false)}
        lead={lead}
        orgId={orgId}
      />

      <ConfirmDialog
        isOpen={archiveConfirmOpen}
        onClose={() => setArchiveConfirmOpen(false)}
        onCancel={() => setArchiveConfirmOpen(false)}
        onConfirm={handleArchive}
        loading={deleteLead.isPending}
        variant="danger"
        title="Archive Lead?"
        message={`Are you sure you want to archive "${lead.fullName}"? Historical audit logs will be preserved.`}
        confirmText="Archive Lead"
      />
    </div>
  );
}
