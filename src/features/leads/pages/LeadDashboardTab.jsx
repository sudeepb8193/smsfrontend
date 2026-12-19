import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  UserX,
  XCircle,
} from 'lucide-react';
import Card from '../../../components/shared/Card';
import Badge from '../../../components/shared/Badge';
import Button from '../../../components/shared/Button';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import Skeleton from '../../../components/shared/Skeleton';
import Toggle from '../../../components/shared/Toggle';
import { useLeadDashboard, useLeadMutations } from '../hooks/useLeads';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from '../components/LeadBadges';
import {
  LEAD_SOURCE_MAP,
  LOST_REASON_MAP,
  formatLeadDateTime,
} from '../utils/leadConstants';

export default function LeadDashboardTab({
  branchId,
  orgId,
  permissions = {},
  onQuickCapture,
  onNavigateTab,
  onFilterNeedsReassignment,
}) {
  const dashboardQuery = useLeadDashboard(branchId, orgId);
  const { updateSettings } = useLeadMutations(orgId);

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (dashboardQuery.isError) {
    return (
      <ErrorMessage
        message="Unable to load Lead Management dashboard metrics."
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const data = dashboardQuery.data || {};
  const byStatus = data.byStatus || {};
  const due = data.dueFollowUps || {};
  const sourceDist = data.sourceDistribution || [];
  const lostReasons = data.lostReasonDistribution || [];
  const recentLeads = data.recentLeads || [];

  const kpiCards = [
    {
      label: 'Total Leads',
      value: data.totalLeads ?? 0,
      icon: Users,
      tone: 'text-primary-500 bg-primary-500/10',
    },
    {
      label: 'New',
      value: byStatus.new ?? 0,
      icon: Sparkles,
      tone: 'text-primary-500 bg-primary-500/10',
    },
    {
      label: 'Contacted',
      value: byStatus.contacted ?? 0,
      icon: Clock,
      tone: 'text-blue-500 bg-blue-500/10',
    },
    {
      label: 'Qualified',
      value: byStatus.qualified ?? 0,
      icon: UserPlus,
      tone: 'text-amber-500 bg-amber-500/10',
    },
    {
      label: 'Converted',
      value: byStatus.converted ?? 0,
      icon: CheckCircle2,
      tone: 'text-emerald-500 bg-emerald-500/10',
    },
    {
      label: 'Lost',
      value: byStatus.lost ?? 0,
      icon: XCircle,
      tone: 'text-rose-500 bg-rose-500/10',
    },
    {
      label: 'Due Follow-ups',
      value: due.totalDue ?? 0,
      icon: CalendarClock,
      tone: 'text-amber-500 bg-amber-500/10',
      onClick: () => onNavigateTab?.('follow-ups'),
    },
    {
      label: 'Overdue',
      value: due.overdue ?? 0,
      icon: AlertTriangle,
      tone: 'text-rose-500 bg-rose-500/10',
      onClick: () => onNavigateTab?.('follow-ups'),
    },
    {
      label: 'Conversion Rate',
      value: `${data.conversionRate ?? 0}%`,
      icon: TrendingUp,
      tone: 'text-emerald-500 bg-emerald-500/10',
    },
  ];

  return (
    <div className="space-y-6" data-testid="leads-dashboard">
      {/* Reassignment / Contact Info Alert Banners */}
      {(data.needsReassignmentCount > 0 || data.needsContactInfoCount > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.needsReassignmentCount > 0 && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <UserX className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-rose-500">
                    {data.needsReassignmentCount} Lead
                    {data.needsReassignmentCount === 1 ? '' : 's'} Require
                    Reassignment
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Assigned staff member was deactivated or terminated.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="danger"
                icon={ArrowRight}
                onClick={() => onFilterNeedsReassignment?.()}
              >
                Review
              </Button>
            </div>
          )}

          {data.needsContactInfoCount > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                    {data.needsContactInfoCount} Lead
                    {data.needsContactInfoCount === 1 ? '' : 's'} Flagged: Needs
                    Contact Info
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    External submissions with missing or malformed phone/email.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                icon={ArrowRight}
                onClick={() => onNavigateTab?.('all')}
              >
                Inspect
              </Button>
            </div>
          )}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              onClick={kpi.onClick}
              className={`p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm flex items-center justify-between gap-3 ${
                kpi.onClick
                  ? 'cursor-pointer hover:border-primary-500/50 transition'
                  : ''
              }`}
            >
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {kpi.label}
                </p>
                <p className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">
                  {kpi.value}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.tone}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Auto-Assignment Setting Strip (Owner / leads.manage) */}
      {permissions.canManage && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Round-Robin Front Desk Auto-Assignment
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Automatically distribute newly captured unassigned leads evenly
                across active Front Desk staff at the lead&apos;s branch.
              </p>
            </div>
            <Toggle
              checked={Boolean(data.leadAutoAssignEnabled)}
              disabled={updateSettings.isPending}
              onChange={(val) =>
                updateSettings.mutate({ leadAutoAssignEnabled: Boolean(val) })
              }
            />
          </div>
        </Card>
      )}

      {/* Source & Lost Reason Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Lead Source Distribution"
          subtitle="Channels generating pre-customer inquiries"
        >
          {sourceDist.length === 0 ? (
            <EmptyState
              title="No lead source data yet"
              description="Capture your first lead to see channel performance."
              action={
                permissions.canCreate && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={UserPlus}
                    onClick={onQuickCapture}
                  >
                    Capture Lead
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {sourceDist.map((item) => {
                const meta = LEAD_SOURCE_MAP[item.source] || {
                  label: item.source,
                };
                return (
                  <div key={item.source} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {meta.label}
                      </span>
                      <span className="text-[var(--text-muted)] font-medium">
                        {item.count} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-input)] overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all"
                        style={{ width: `${Math.min(100, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          title="Lost Reason Breakdown"
          subtitle="Why leads exited the active pipeline"
        >
          {lostReasons.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No leads marked as Lost yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {lostReasons.map((item) => {
                const meta = LOST_REASON_MAP[item.reason] || {
                  label: item.reason,
                };
                return (
                  <div
                    key={item.reason}
                    className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs"
                  >
                    <span className="font-semibold text-[var(--text-primary)]">
                      {meta.label}
                    </span>
                    <Badge variant="danger" size="small">
                      {item.count}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Leads */}
      <Card
        title="Recent Leads"
        subtitle="Latest pre-customer inquiries captured in your scope"
        action={
          <Button
            size="sm"
            variant="outline"
            icon={ArrowRight}
            onClick={() => onNavigateTab?.('all')}
          >
            View All Leads
          </Button>
        }
      >
        {recentLeads.length === 0 ? (
          <EmptyState
            title="No leads captured yet"
            description="Log walk-in, phone, referral, or website inquiries to start tracking your pipeline."
            action={
              permissions.canCreate && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={UserPlus}
                  onClick={onQuickCapture}
                >
                  Capture First Lead
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {recentLeads.map((lead) => (
              <div
                key={lead.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/leads/${lead.id}`}
                      className="text-sm font-bold text-[var(--text-primary)] hover:text-primary-500 transition-colors"
                    >
                      {lead.fullName}
                    </Link>
                    <LeadStatusBadge status={lead.status} />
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
                  <p className="text-xs text-[var(--text-muted)]">
                    {[
                      lead.phoneNumber
                        ? `${lead.phoneCountryCode || ''} ${lead.phoneNumber}`
                        : null,
                      lead.email,
                      lead.branch?.name,
                      lead.interestedService?.name,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <StaffAssigneeAvatar staff={lead.activeAssignment?.staff} />
                  <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
                    {formatLeadDateTime(lead.createdAt, data.timezone)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
