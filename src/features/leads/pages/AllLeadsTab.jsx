import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Eye,
  Kanban,
  RotateCcw,
  Table2,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import SearchInput from '../../../components/shared/SearchInput';
import CustomSelector from '../../../components/shared/CustomSelector';
import DatePicker from '../../../components/shared/DatePicker';
import ViewToggle from '../../../components/shared/ViewToggle';
import Pagination from '../../../components/shared/Pagination';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import Skeleton from '../../../components/shared/Skeleton';
import { ResourceActionMenu } from '../../resources/components/ResourceActionMenu';
import LeadKanbanBoard from '../components/LeadKanbanBoard';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from '../components/LeadBadges';
import {
  useLeadLookups,
  useLeadMutations,
  useLeadsKanban,
  useLeadsList,
} from '../hooks/useLeads';
import {
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_META,
  LEAD_STATUS_ORDER,
  formatLeadDateTime,
} from '../utils/leadConstants';

export default function AllLeadsTab({
  activeBranchId = '',
  initialNeedsReassignment = false,
  orgId,
  permissions = {},
  onQuickCapture,
  onAssign,
  onBulkAssign,
  onLogFollowUp,
  onConvert,
  onMarkLost,
  onReopen,
}) {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('sms_leads_view_mode') || 'kanban';
    } catch {
      return 'kanban';
    }
  });

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    leadSource: '',
    assignedStaffId: '',
    interestedServiceId: '',
    startDate: '',
    endDate: '',
    needsReassignment: initialNeedsReassignment ? true : undefined,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 20,
  });

  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    setFilters((p) => ({ ...p, page: 1 }));
    setSelectedIds([]);
  }, [activeBranchId]);

  useEffect(() => {
    if (initialNeedsReassignment) {
      setFilters((p) => ({ ...p, needsReassignment: true, page: 1 }));
    }
  }, [initialNeedsReassignment]);

  const handleViewChange = (next) => {
    setViewMode(next);
    try {
      localStorage.setItem('sms_leads_view_mode', next);
    } catch {
      // ignore storage errors
    }
  };

  const { services, staff } = useLeadLookups(activeBranchId, orgId);
  const { transitionStatus } = useLeadMutations(orgId);

  const queryParams = {
    search: filters.search || undefined,
    status: viewMode === 'table' ? filters.status || undefined : undefined,
    leadSource: filters.leadSource || undefined,
    branchId: activeBranchId || undefined,
    assignedStaffId: filters.assignedStaffId || undefined,
    interestedServiceId: filters.interestedServiceId || undefined,
    startDate: filters.startDate ? `${filters.startDate}T00:00:00.000Z` : undefined,
    endDate: filters.endDate ? `${filters.endDate}T23:59:59.999Z` : undefined,
    needsReassignment:
      filters.needsReassignment === true ? 'true' : undefined,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    page: filters.page,
    limit: filters.limit,
    perColumnLimit: 20,
  };

  const kanbanQuery = useLeadsKanban(queryParams, orgId, {
    enabled: viewMode === 'kanban',
  });
  const tableQuery = useLeadsList(queryParams, orgId, {
    enabled: viewMode === 'table',
  });

  const tableItems = tableQuery.data?.items || [];
  const pagination = tableQuery.data?.pagination || {
    currentPage: filters.page,
    totalPages: 1,
    totalRecords: tableItems.length,
    pageSize: filters.limit,
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const selectableTableItems = tableItems.filter(
    (l) => l.status !== 'converted',
  );
  const allTableSelected =
    selectableTableItems.length > 0 &&
    selectableTableItems.every((l) => selectedIds.includes(l.id));

  const toggleSelectAll = () => {
    if (allTableSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableTableItems.map((l) => l.id));
    }
  };

  const selectedLeadObjects = tableItems.filter((l) =>
    selectedIds.includes(l.id),
  );

  const resetFilters = () => {
    setFilters({
      search: '',
      status: '',
      leadSource: '',
      assignedStaffId: '',
      interestedServiceId: '',
      startDate: '',
      endDate: '',
      needsReassignment: undefined,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 20,
    });
    setSelectedIds([]);
  };

  const handleStatusTransition = (lead, toStatus) => {
    transitionStatus.mutate({ id: lead.id, toStatus });
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.leadSource ||
      filters.assignedStaffId ||
      filters.interestedServiceId ||
      filters.startDate ||
      filters.endDate ||
      filters.needsReassignment,
  );

  return (
    <div className="space-y-4" data-testid="all-leads-tab">
      {/* Toolbar & Filters */}
      <Card>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[240px]">
              <SearchInput
                placeholder="Search by name, phone, email, or source details..."
                value={filters.search}
                onChange={(val) =>
                  setFilters((p) => ({ ...p, search: val, page: 1 }))
                }
              />
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <ViewToggle
                value={viewMode}
                onChange={handleViewChange}
                options={[
                  {
                    id: 'kanban',
                    label: 'Kanban',
                    icon: Kanban,
                    title: 'Kanban Board View',
                  },
                  {
                    id: 'table',
                    label: 'Table',
                    icon: Table2,
                    title: 'Table View',
                  },
                ]}
              />

              <Button
                size="sm"
                variant={filters.needsReassignment ? 'danger' : 'outline'}
                onClick={() =>
                  setFilters((p) => ({
                    ...p,
                    needsReassignment: p.needsReassignment ? undefined : true,
                    page: 1,
                  }))
                }
              >
                Needs Reassignment
              </Button>

              {hasActiveFilters && (
                <Button size="sm" variant="ghost" onClick={resetFilters}>
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {viewMode === 'table' && (
              <CustomSelector
                placeholder="All Statuses"
                options={LEAD_STATUS_ORDER.map((s) => ({
                  value: s,
                  label: LEAD_STATUS_META[s].label,
                }))}
                value={filters.status}
                onChange={(val) =>
                  setFilters((p) => ({ ...p, status: val || '', page: 1 }))
                }
              />
            )}

            <CustomSelector
              placeholder="All Sources"
              options={LEAD_SOURCE_OPTIONS.map((s) => ({
                value: s.value,
                label: s.label,
              }))}
              value={filters.leadSource}
              onChange={(val) =>
                setFilters((p) => ({ ...p, leadSource: val || '', page: 1 }))
              }
            />

            <CustomSelector
              placeholder="All Assignees"
              options={staff.map((s) => ({ value: s.id, label: s.fullName }))}
              value={filters.assignedStaffId}
              onChange={(val) =>
                setFilters((p) => ({
                  ...p,
                  assignedStaffId: val || '',
                  page: 1,
                }))
              }
            />

            <CustomSelector
              placeholder="All Services"
              options={services.map((s) => ({ value: s.id, label: s.name }))}
              value={filters.interestedServiceId}
              onChange={(val) =>
                setFilters((p) => ({
                  ...p,
                  interestedServiceId: val || '',
                  page: 1,
                }))
              }
            />

            <DatePicker
              placeholder="From Date"
              value={filters.startDate}
              onChange={(val) =>
                setFilters((p) => ({
                  ...p,
                  startDate: typeof val === 'string' ? val : String(val || ''),
                  page: 1,
                }))
              }
            />

            <DatePicker
              placeholder="To Date"
              value={filters.endDate}
              onChange={(val) =>
                setFilters((p) => ({
                  ...p,
                  endDate: typeof val === 'string' ? val : String(val || ''),
                  page: 1,
                }))
              }
            />
          </div>
        </div>
      </Card>

      {/* Bulk Selection Bar */}
      {viewMode === 'table' &&
        selectedIds.length > 0 &&
        permissions.canBulkAssign && (
          <div className="p-3 rounded-xl bg-primary-500/10 border border-primary-500/30 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-primary-500">
              {selectedIds.length} lead(s) selected
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedIds([])}
              >
                Clear Selection
              </Button>
              <Button
                size="sm"
                variant="primary"
                icon={Users}
                onClick={() => onBulkAssign?.(selectedLeadObjects)}
              >
                Bulk Reassign
              </Button>
            </div>
          </div>
        )}

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <>
          {kanbanQuery.isLoading ? (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {LEAD_STATUS_ORDER.map((s) => (
                <Skeleton
                  key={s}
                  className="w-[300px] h-[420px] flex-shrink-0 rounded-2xl"
                />
              ))}
            </div>
          ) : kanbanQuery.isError ? (
            <ErrorMessage
              message="Failed to load Kanban pipeline."
              onRetry={() => kanbanQuery.refetch()}
            />
          ) : (
            <LeadKanbanBoard
              columns={kanbanQuery.data?.columns || {}}
              permissions={permissions}
              onStatusTransition={handleStatusTransition}
              onAssign={onAssign}
              onLogFollowUp={onLogFollowUp}
              onConvert={onConvert}
              onMarkLost={onMarkLost}
              onReopen={onReopen}
            />
          )}
        </>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <>
          {tableQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : tableQuery.isError ? (
            <ErrorMessage
              message="Failed to load leads table."
              onRetry={() => tableQuery.refetch()}
            />
          ) : tableItems.length === 0 ? (
            <EmptyState
              title="No matching leads"
              description={
                hasActiveFilters
                  ? 'Try adjusting or clearing your filters to view more leads.'
                  : 'Capture your first lead to start tracking follow-ups and conversions.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" onClick={resetFilters}>
                    Clear Filters
                  </Button>
                ) : (
                  permissions.canCreate && (
                    <Button
                      variant="primary"
                      icon={UserPlus}
                      onClick={onQuickCapture}
                    >
                      Capture Lead
                    </Button>
                  )
                )
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-color)] bg-[var(--bg-input)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        {permissions.canBulkAssign && (
                          <th className="px-4 py-3 w-10">
                            <input
                              type="checkbox"
                              checked={allTableSelected}
                              onChange={toggleSelectAll}
                              aria-label="Select all leads"
                              className="rounded border-[var(--border-color)] text-primary-500"
                            />
                          </th>
                        )}
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setFilters((p) => ({
                                ...p,
                                sortBy: 'fullName',
                                sortOrder:
                                  p.sortBy === 'fullName' &&
                                  p.sortOrder === 'asc'
                                    ? 'desc'
                                    : 'asc',
                              }))
                            }
                            className="inline-flex items-center gap-1 font-bold hover:text-[var(--text-primary)]"
                          >
                            Lead <ArrowUpDown className="w-3 h-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">Source</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Branch & Service</th>
                        <th className="px-4 py-3">Assigned To</th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setFilters((p) => ({
                                ...p,
                                sortBy: 'createdAt',
                                sortOrder:
                                  p.sortBy === 'createdAt' &&
                                  p.sortOrder === 'desc'
                                    ? 'asc'
                                    : 'desc',
                              }))
                            }
                            className="inline-flex items-center gap-1 font-bold hover:text-[var(--text-primary)]"
                          >
                            Created <ArrowUpDown className="w-3 h-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-color)] text-xs">
                      {tableItems.map((lead) => {
                        const isTerminal =
                          lead.status === 'converted' || lead.status === 'lost';
                        return (
                          <tr
                            key={lead.id}
                            data-testid={`lead-table-row-${lead.id}`}
                            className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                          >
                            {permissions.canBulkAssign && (
                              <td className="px-4 py-3">
                                <input
                                  type="checkbox"
                                  disabled={lead.status === 'converted'}
                                  checked={selectedIds.includes(lead.id)}
                                  onChange={() => toggleSelect(lead.id)}
                                  aria-label={`Select ${lead.fullName}`}
                                  className="rounded border-[var(--border-color)] text-primary-500 disabled:opacity-40"
                                />
                              </td>
                            )}
                            <td className="px-4 py-3">
                              <Link
                                to={`/leads/${lead.id}`}
                                className="font-bold text-sm text-[var(--text-primary)] hover:text-primary-500 transition-colors block"
                              >
                                {lead.fullName}
                              </Link>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {[
                                  lead.phoneNumber
                                    ? `${lead.phoneCountryCode || ''} ${lead.phoneNumber}`
                                    : null,
                                  lead.email,
                                ]
                                  .filter(Boolean)
                                  .join(' • ') || 'No contact info'}
                              </p>
                              <div className="mt-1">
                                <LeadAttentionBadges
                                  needsContactInfo={lead.needsContactInfo}
                                  contactValidationNote={
                                    lead.contactValidationNote
                                  }
                                  needsReassignment={lead.needsReassignment}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <LeadSourceBadge
                                source={lead.leadSource}
                                sourceDetail={lead.sourceDetail}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <LeadStatusBadge status={lead.status} />
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-[var(--text-primary)]">
                                {lead.branch?.name || 'Organization-wide'}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {lead.interestedService?.name || '—'}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <StaffAssigneeAvatar
                                staff={lead.activeAssignment?.staff}
                              />
                            </td>
                            <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">
                              {formatLeadDateTime(lead.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end">
                                <ResourceActionMenu
                                  ariaLabel={`Actions for ${lead.fullName}`}
                                  items={[
                                    {
                                      label: 'View Details',
                                      icon: Eye,
                                      onClick: () => navigate(`/leads/${lead.id}`),
                                    },
                                    !isTerminal &&
                                      permissions.canAssign && {
                                        label: lead.activeAssignment
                                          ? 'Reassign Lead'
                                          : 'Assign Lead',
                                        icon: UserCheck,
                                        onClick: () => onAssign?.(lead),
                                      },
                                    !isTerminal &&
                                      permissions.canFollowUp && {
                                        label: 'Log Follow-up',
                                        icon: CalendarClock,
                                        onClick: () => onLogFollowUp?.(lead),
                                      },
                                    !isTerminal &&
                                      permissions.canUpdate &&
                                      (lead.status === 'new' ||
                                        lead.status === 'contacted') && {
                                        label:
                                          lead.status === 'new'
                                            ? 'Move to Contacted'
                                            : 'Move to Qualified',
                                        icon: ArrowRight,
                                        onClick: () =>
                                          handleStatusTransition(
                                            lead,
                                            lead.status === 'new'
                                              ? 'contacted'
                                              : 'qualified',
                                          ),
                                      },
                                    !isTerminal &&
                                      permissions.canConvert && {
                                        label: 'Convert to Customer',
                                        icon: CheckCircle2,
                                        onClick: () => onConvert?.(lead),
                                      },
                                    lead.status === 'converted' &&
                                      lead.convertedCustomerId && {
                                        label: 'Open Customer Profile',
                                        icon: ExternalLink,
                                        onClick: () =>
                                          navigate(
                                            `/customers/${lead.convertedCustomerId}`,
                                          ),
                                      },
                                    lead.status === 'lost' &&
                                      permissions.canReopen && {
                                        label: 'Reopen Lead',
                                        icon: RotateCcw,
                                        onClick: () => onReopen?.(lead),
                                      },
                                    !isTerminal &&
                                      permissions.canMarkLost && {
                                        label: 'Mark as Lost',
                                        icon: XCircle,
                                        danger: true,
                                        onClick: () => onMarkLost?.(lead),
                                      },
                                  ]}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalRecords}
                pageSize={filters.limit}
                onPageChange={(p) =>
                  setFilters((prev) => ({ ...prev, page: p }))
                }
                onPageSizeChange={(sz) =>
                  setFilters((prev) => ({ ...prev, limit: sz, page: 1 }))
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
