import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Eye,
  Mail,
  Phone,
  UserCheck,
  XCircle,
} from 'lucide-react';
import Card from '../../../components/shared/Card';
import SearchInput from '../../../components/shared/SearchInput';
import CustomSelector from '../../../components/shared/CustomSelector';
import Pagination from '../../../components/shared/Pagination';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import Skeleton from '../../../components/shared/Skeleton';
import { ResourceActionMenu } from '../../resources/components/ResourceActionMenu';
import { useLeadMutations, useMyLeads } from '../hooks/useLeads';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
} from '../components/LeadBadges';
import {
  LEAD_STATUS_META,
  LEAD_STATUS_ORDER,
  formatLeadDateTime,
} from '../utils/leadConstants';

export default function MyLeadsTab({
  branchId = '',
  orgId,
  permissions = {},
  onLogFollowUp,
  onConvert,
  onMarkLost,
}) {
  const navigate = useNavigate();
  const [params, setParams] = useState({
    search: '',
    status: '',
    page: 1,
    limit: 20,
  });

  const myLeadsQuery = useMyLeads(
    {
      branchId: branchId || undefined,
      search: params.search || undefined,
      status: params.status || undefined,
      page: params.page,
      limit: params.limit,
    },
    orgId,
  );
  const { transitionStatus } = useLeadMutations(orgId);

  const items = myLeadsQuery.data?.items || [];
  const pagination = myLeadsQuery.data?.pagination || {
    currentPage: params.page,
    totalPages: 1,
    totalRecords: items.length,
    pageSize: params.limit,
  };

  return (
    <div className="space-y-4" data-testid="my-leads-tab">
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px]">
            <SearchInput
              placeholder="Search your assigned leads..."
              value={params.search}
              onChange={(val) =>
                setParams((p) => ({ ...p, search: val, page: 1 }))
              }
            />
          </div>
          <div className="w-48">
            <CustomSelector
              placeholder="All Statuses"
              options={LEAD_STATUS_ORDER.map((s) => ({
                value: s,
                label: LEAD_STATUS_META[s].label,
              }))}
              value={params.status}
              onChange={(val) =>
                setParams((p) => ({ ...p, status: val || '', page: 1 }))
              }
            />
          </div>
        </div>
      </Card>

      {myLeadsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : myLeadsQuery.isError ? (
        <ErrorMessage
          message="Failed to load your assigned leads."
          onRetry={() => myLeadsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No leads assigned to you"
          description="Leads assigned to your staff profile will appear here so you can plan your follow-ups."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((lead) => {
              const isTerminal =
                lead.status === 'converted' || lead.status === 'lost';
              const nextStage =
                lead.status === 'new'
                  ? 'contacted'
                  : lead.status === 'contacted'
                  ? 'qualified'
                  : null;

              return (
                <Card key={lead.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <Link
                        to={`/leads/${lead.id}`}
                        className="text-base font-bold text-[var(--text-primary)] hover:text-primary-500 transition-colors block truncate"
                      >
                        {lead.fullName}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <LeadStatusBadge status={lead.status} />
                        <LeadSourceBadge
                          source={lead.leadSource}
                          sourceDetail={lead.sourceDetail}
                        />
                      </div>
                    </div>
                    <ResourceActionMenu
                      ariaLabel={`Actions for ${lead.fullName}`}
                      items={[
                        {
                          label: 'View Details',
                          icon: Eye,
                          onClick: () => navigate(`/leads/${lead.id}`),
                        },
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
                                transitionStatus.mutate({
                                  id: lead.id,
                                  toStatus: nextStage,
                                }),
                            }
                          : null,
                        !isTerminal && permissions.canConvert
                          ? {
                              label: 'Convert to Customer',
                              icon: CheckCircle2,
                              onClick: () => onConvert?.(lead),
                            }
                          : null,
                        lead.status === 'converted' && lead.convertedCustomerId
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

                  <LeadAttentionBadges
                    needsContactInfo={lead.needsContactInfo}
                    contactValidationNote={lead.contactValidationNote}
                    needsReassignment={lead.needsReassignment}
                  />

                  <div className="space-y-1 text-xs text-[var(--text-muted)]">
                    {lead.phoneNumber && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-primary-500" />
                        {lead.phoneCountryCode || ''} {lead.phoneNumber}
                      </p>
                    )}
                    {lead.email && (
                      <p className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-primary-500" />
                        {lead.email}
                      </p>
                    )}
                    {lead.nextFollowUpAt && !isTerminal && (
                      <p className="flex items-center gap-1.5 text-amber-500 font-medium">
                        <CalendarClock className="w-3.5 h-3.5" />
                        Next follow-up: {formatLeadDateTime(lead.nextFollowUpAt)}
                      </p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalRecords}
            pageSize={params.limit}
            onPageChange={(p) => setParams((prev) => ({ ...prev, page: p }))}
            onPageSizeChange={(sz) =>
              setParams((prev) => ({ ...prev, limit: sz, page: 1 }))
            }
          />
        </div>
      )}
    </div>
  );
}
