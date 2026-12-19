import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  Clock,
  Eye,
  Mail,
  Phone,
  Sparkles,
} from 'lucide-react';
import Card from '../../../components/shared/Card';
import Badge from '../../../components/shared/Badge';
import Button from '../../../components/shared/Button';
import Toggle from '../../../components/shared/Toggle';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import Skeleton from '../../../components/shared/Skeleton';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { useDueFollowUps } from '../hooks/useLeads';
import {
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from '../components/LeadBadges';
import {
  FOLLOWUP_OUTCOME_MAP,
  formatLeadDateTime,
} from '../utils/leadConstants';

export default function DueFollowUpsTab({
  branchId,
  orgId,
  permissions = {},
  onLogFollowUp,
}) {
  const [bucket, setBucket] = useState('overdue');
  const [myLeadsOnly, setMyLeadsOnly] = useState(false);

  const dueQuery = useDueFollowUps(
    {
      bucket: 'all',
      branchId: branchId || undefined,
      myLeads: myLeadsOnly ? 'true' : undefined,
      limit: 50,
    },
    orgId,
  );

  const data = dueQuery.data || {};
  const counts = data.counts || {
    overdue: 0,
    due_today: 0,
    upcoming: 0,
    unscheduled: 0,
  };

  const bucketTabs = [
    {
      id: 'overdue',
      label: 'Overdue',
      icon: AlertTriangle,
      count: counts.overdue,
    },
    {
      id: 'due_today',
      label: 'Due Today',
      icon: CalendarClock,
      count: counts.due_today,
    },
    {
      id: 'upcoming',
      label: 'Upcoming',
      icon: Clock,
      count: counts.upcoming,
    },
    {
      id: 'unscheduled',
      label: 'No Scheduled Follow-up',
      icon: Sparkles,
      count: counts.unscheduled,
    },
  ];

  const items = data[bucket] || [];

  return (
    <div className="space-y-4" data-testid="due-followups-tab">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <UnderlineTabs
            tabs={bucketTabs}
            activeTab={bucket}
            onChange={setBucket}
          />
          <div className="flex items-center gap-2.5 text-xs">
            <span className="font-medium text-[var(--text-muted)]">
              My Leads Only
            </span>
            <Toggle
              checked={myLeadsOnly}
              onChange={(val) => setMyLeadsOnly(Boolean(val))}
            />
          </div>
        </div>
        {data.timezone && (
          <p className="text-[11px] text-[var(--text-muted)] mt-2">
            Schedule computed in organization timezone:{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              {data.timezone}
            </span>{' '}
            ({data.localDate})
          </p>
        )}
      </Card>

      {dueQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : dueQuery.isError ? (
        <ErrorMessage
          message="Failed to load due follow-ups."
          onRetry={() => dueQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={`No ${bucket.replace('_', ' ')} follow-ups`}
          description="You are caught up for this follow-up category."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const outcomeMeta = item.latestFollowUp?.outcome
              ? FOLLOWUP_OUTCOME_MAP[item.latestFollowUp.outcome]
              : null;
            const leadObj = {
              id: item.leadId,
              fullName: item.fullName,
              phoneCountryCode: item.phoneCountryCode,
              phoneNumber: item.phoneNumber,
              email: item.email,
              branch: item.branch,
              status: item.status,
            };

            return (
              <div
                key={item.leadId}
                data-testid={`due-followup-item-${item.leadId}`}
                className={`p-4 rounded-2xl bg-[var(--bg-card)] border ${
                  bucket === 'overdue'
                    ? 'border-rose-500/40'
                    : bucket === 'due_today'
                    ? 'border-amber-500/40'
                    : 'border-[var(--border-color)]'
                } shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/leads/${item.leadId}`}
                      className="text-sm font-bold text-[var(--text-primary)] hover:text-primary-500 transition-colors"
                    >
                      {item.fullName}
                    </Link>
                    <LeadStatusBadge status={item.status} />
                    <LeadSourceBadge source={item.leadSource} />
                    {outcomeMeta && (
                      <Badge variant={outcomeMeta.variant} size="small">
                        Last: {outcomeMeta.label}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                    {item.phoneNumber && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-primary-500" />
                        {item.phoneCountryCode || ''} {item.phoneNumber}
                      </span>
                    )}
                    {item.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-primary-500" />
                        {item.email}
                      </span>
                    )}
                    {item.branch && <span>{item.branch.name}</span>}
                  </div>

                  {item.scheduledAt && (
                    <p
                      className={`text-xs font-semibold flex items-center gap-1.5 ${
                        bucket === 'overdue'
                          ? 'text-rose-500'
                          : bucket === 'due_today'
                          ? 'text-amber-500'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      Scheduled:{' '}
                      {formatLeadDateTime(item.scheduledAt, data.timezone)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
                  <StaffAssigneeAvatar staff={item.assignedStaff} />
                  <Link to={`/leads/${item.leadId}`}>
                    <Button size="sm" variant="ghost" icon={Eye}>
                      View
                    </Button>
                  </Link>
                  {permissions.canFollowUp && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={CalendarClock}
                      onClick={() => onLogFollowUp?.(leadObj)}
                    >
                      Log Follow-up
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
