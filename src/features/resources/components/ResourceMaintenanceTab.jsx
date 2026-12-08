import { useState } from 'react';
import DataTable from '../../../components/tables/DataTable/DataTable';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import SearchInput from '../../../components/shared/SearchInput';
import DatePicker from '../../../components/shared/DatePicker';
import CustomSelector from '../../../components/shared/CustomSelector';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import EmptyState from '../../../components/shared/EmptyState';
import Skeleton from '../../../components/shared/Skeleton';
import Pagination from '../../../components/shared/Pagination';
import ViewToggle from '../../../components/shared/ViewToggle';
import ResourceActionMenu from './ResourceActionMenu';
import MaintenanceLogModal from './modals/MaintenanceLogModal';
import {
  useCreateMaintenanceLog,
  useMaintenanceLogs,
  useResourcesList,
  useUpdateMaintenanceLog,
  useUpdateMaintenanceStatus,
} from '../hooks/useResources';
import {
  MAINTENANCE_STATUS_META,
  MAINTENANCE_STATUS_OPTIONS,
  MAINTENANCE_TYPE_META,
  MAINTENANCE_TYPE_OPTIONS,
  formatDateNice,
} from '../utils/resourceHelpers';
import { CheckCircle2, DollarSign, Edit2, Plus, Wrench } from 'lucide-react';

export default function ResourceMaintenanceTab({
  organizationId,
  branches = [],
  activeBranchId = '',
  allowBranchSelect = false,
  canManageMaintenance = false,
  initialResourceId = '',
  openModalSignal = false,
  onClearModalSignal,
}) {
  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_resource_maintenance_view_mode') || 'list',
  );
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState(activeBranchId || 'all');
  const [resourceFilter, setResourceFilter] = useState(initialResourceId || 'all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() =>
    (localStorage.getItem('sms_resource_maintenance_view_mode') || 'list') === 'grid' ? 12 : 10,
  );

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setLimit(mode === 'grid' ? 12 : 10);
    setPage(1);
    localStorage.setItem('sms_resource_maintenance_view_mode', mode);
  };

  const [modalOpen, setModalOpen] = useState(Boolean(openModalSignal));
  const [editingLog, setEditingLog] = useState(null);
  const [reactivatePromptLog, setReactivatePromptLog] = useState(null);

  const effectiveBranchParam = allowBranchSelect
    ? branchFilter !== 'all'
      ? branchFilter
      : undefined
    : activeBranchId || branches[0]?.id || undefined;

  const { data: resourcesData } = useResourcesList(
    organizationId,
    effectiveBranchParam,
    { limit: 100 },
  );
  const resources = resourcesData?.items || [];

  const { data, isLoading, isFetching } = useMaintenanceLogs(
    organizationId,
    effectiveBranchParam,
    {
      resourceId: resourceFilter !== 'all' ? resourceFilter : undefined,
      maintenanceType: typeFilter !== 'all' ? typeFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      search,
      page,
      limit,
    },
  );

  const createMutation = useCreateMaintenanceLog(organizationId);
  const updateMutation = useUpdateMaintenanceLog(organizationId);
  const statusMutation = useUpdateMaintenanceStatus(organizationId);

  const items = data?.items || [];
  const totalCost = data?.totalCost ?? 0;
  const pagination = data?.pagination || {
    currentPage: page,
    pageSize: limit,
    totalRecords: 0,
    totalPages: 1,
  };

  const handleSaveMaintenance = async ({ id, dto }) => {
    let res;
    if (id) {
      res = await updateMutation.mutateAsync({ id, dto });
    } else {
      res = await createMutation.mutateAsync(dto);
    }

    if (res?.requiresReactivationConfirmation && res?.maintenanceLog) {
      setReactivatePromptLog(res.maintenanceLog);
    }
    onClearModalSignal?.();
  };

  const handleQuickComplete = async (row) => {
    const res = await statusMutation.mutateAsync({
      id: row.id,
      dto: {
        status: 'completed',
        endDate: row.endDate || new Date().toISOString().slice(0, 10),
      },
    });
    if (res?.requiresReactivationConfirmation) {
      setReactivatePromptLog(res.maintenanceLog || row);
    }
  };

  const handleConfirmReactivate = async (shouldReactivate) => {
    if (!reactivatePromptLog) return;
    const target = reactivatePromptLog;
    setReactivatePromptLog(null);
    if (shouldReactivate) {
      await statusMutation.mutateAsync({
        id: target.id,
        dto: {
          status: 'completed',
          reactivateResource: true,
        },
      });
    }
  };

  const renderRowActions = (row) => {
    const actionItems = [
      canManageMaintenance &&
        row.status !== 'completed' && {
          label: 'Mark Completed',
          icon: CheckCircle2,
          iconClass: 'text-emerald-500',
          onClick: () => handleQuickComplete(row),
        },
      canManageMaintenance && {
        label: 'Edit Maintenance Event',
        icon: Edit2,
        onClick: () => {
          setEditingLog(row);
          setModalOpen(true);
        },
      },
    ];

    return (
      <div className="flex items-center justify-end">
        <ResourceActionMenu
          items={actionItems}
          ariaLabel={`Actions for ${row.resource?.label || 'maintenance event'}`}
        />
      </div>
    );
  };

  const columns = [
    {
      header: 'Resource',
      accessor: 'resource',
      cell: (row) => (
        <div>
          <div className="font-bold text-[var(--text-primary)]">
            {row.resource?.label || 'Resource'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {row.resource?.branch?.name || ''} • {row.resource?.resourceType?.name || ''}
          </div>
        </div>
      ),
    },
    {
      header: 'Type & Issue',
      accessor: 'maintenanceType',
      cell: (row) => {
        const tm = MAINTENANCE_TYPE_META[row.maintenanceType] || MAINTENANCE_TYPE_META.scheduled;
        return (
          <div className="space-y-1">
            <Badge variant={tm.variant} size="small">
              {tm.label}
            </Badge>
            {row.reportedIssue && (
              <div className="text-xs text-[var(--text-secondary)] max-w-xs line-clamp-1">
                {row.reportedIssue}
              </div>
            )}
          </div>
        );
      },
    },
    {
      header: 'Dates',
      cell: (row) => (
        <div className="font-mono text-xs text-[var(--text-secondary)]">
          <div>Start: {formatDateNice(row.startDate)}</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            End: {row.endDate ? formatDateNice(row.endDate) : 'Ongoing'}
          </div>
        </div>
      ),
    },
    {
      header: 'Vendor & Cost',
      cell: (row) => (
        <div className="text-xs">
          <div className="font-mono font-bold text-[var(--text-primary)]">
            {row.costAmount !== null && row.costAmount !== undefined
              ? Number(row.costAmount).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              : '—'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {row.vendorName || 'Internal'}
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (row) => {
        const sm = MAINTENANCE_STATUS_META[row.status] || MAINTENANCE_STATUS_META.open;
        return (
          <Badge variant={sm.variant} size="small">
            {sm.label}
          </Badge>
        );
      },
    },
    {
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (row) => renderRowActions(row),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Spend & Filter Header */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
              <DollarSign size={18} />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Filtered Maintenance Spend
              </div>
              <div className="text-lg font-black text-[var(--text-primary)] font-mono">
                {Number(totalCost).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canManageMaintenance && (
              <Button
                variant="primary"
                icon={Plus}
                onClick={() => {
                  setEditingLog(null);
                  setModalOpen(true);
                }}
              >
                Log Maintenance
              </Button>
            )}
            <ViewToggle value={viewMode} onChange={handleViewModeChange} />
          </div>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            allowBranchSelect && branches.length > 0 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
          } gap-2.5`}
        >
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch('');
              setPage(1);
            }}
            placeholder="Search issue, vendor..."
          />

          {allowBranchSelect && branches.length > 0 && (
            <CustomSelector
              value={branchFilter}
              onChange={(val) => {
                setBranchFilter(val);
                setResourceFilter('all');
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Permitted Branches' },
                ...branches.map((b) => ({ value: b.id, label: b.name })),
              ]}
              isSearchable={false}
              isClearable={false}
            />
          )}

          <CustomSelector
            value={resourceFilter}
            onChange={(val) => {
              setResourceFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Resources' },
              ...resources.map((r) => ({ value: r.id, label: r.label })),
            ]}
            isSearchable={false}
            isClearable={false}
          />

          <CustomSelector
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Types' },
              ...MAINTENANCE_TYPE_OPTIONS,
            ]}
            isSearchable={false}
            isClearable={false}
          />

          <CustomSelector
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Statuses' },
              ...MAINTENANCE_STATUS_OPTIONS,
            ]}
            isSearchable={false}
            isClearable={false}
          />

          <div className="grid grid-cols-2 gap-1.5">
            <DatePicker
              value={startDate}
              onChange={(val) => {
                setStartDate(String(val));
                setPage(1);
              }}
              placeholder="From"
            />
            <DatePicker
              value={endDate}
              onChange={(val) => {
                setEndDate(String(val));
                setPage(1);
              }}
              placeholder="To"
            />
          </div>
        </div>
      </div>

      {viewMode === 'grid' ? (
        isLoading && items.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, idx) => (
              <Skeleton key={idx} className="h-48 w-full rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
            <EmptyState
              icon={Wrench}
              title="No maintenance events recorded"
              description={
                search || resourceFilter !== 'all' || typeFilter !== 'all' || statusFilter !== 'all' || startDate || endDate
                  ? 'No maintenance events match your current filters.'
                  : 'Log scheduled servicing, breakdowns, or inspections for branch resources.'
              }
              action={
                canManageMaintenance && (
                  <Button
                    variant="primary"
                    size="small"
                    icon={Plus}
                    onClick={() => {
                      setEditingLog(null);
                      setModalOpen(true);
                    }}
                  >
                    Log Maintenance
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {items.map((row) => {
                const tm = MAINTENANCE_TYPE_META[row.maintenanceType] || MAINTENANCE_TYPE_META.scheduled;
                const sm = MAINTENANCE_STATUS_META[row.status] || MAINTENANCE_STATUS_META.open;
                return (
                  <div
                    key={row.id}
                    className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs hover:border-primary-500/40 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={tm.variant} size="small">
                          {tm.label}
                        </Badge>
                        <Badge variant={sm.variant} size="small">
                          {sm.label}
                        </Badge>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {row.resource?.label || 'Resource'}
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {row.resource?.branch?.name || ''}
                          {row.resource?.resourceType?.name ? ` • ${row.resource.resourceType.name}` : ''}
                        </p>
                      </div>

                      {row.reportedIssue && (
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                          {row.reportedIssue}
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)]">
                          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Cost
                          </div>
                          <div className="font-mono font-bold text-[var(--text-primary)] truncate">
                            {row.costAmount !== null && row.costAmount !== undefined
                              ? Number(row.costAmount).toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })
                              : '—'}
                          </div>
                        </div>
                        <div className="p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)]">
                          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Vendor
                          </div>
                          <div className="text-xs font-medium text-[var(--text-secondary)] truncate">
                            {row.vendorName || 'Internal'}
                          </div>
                        </div>
                      </div>

                      <div className="text-[11px] font-mono text-[var(--text-muted)] flex items-center justify-between">
                        <span>Start: {formatDateNice(row.startDate)}</span>
                        <span>End: {row.endDate ? formatDateNice(row.endDate) : 'Ongoing'}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-end">
                      {renderRowActions(row)}
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              currentPage={pagination.currentPage || page}
              totalPages={pagination.totalPages || 1}
              totalItems={pagination.totalRecords ?? items.length}
              pageSize={pagination.pageSize || limit}
              pageSizeOptions={[12, 24, 48, 96]}
              onPageChange={setPage}
              onPageSizeChange={(newSize) => {
                setLimit(newSize);
                setPage(1);
              }}
            />
          </div>
        )
      ) : (
        <DataTable
          columns={columns}
          data={items}
          loading={isLoading}
          isFetching={isFetching}
          emptyMessage="No maintenance events recorded"
          pagination={{
            currentPage: pagination.currentPage || page,
            totalPages: pagination.totalPages || 1,
            totalItems: pagination.totalRecords ?? items.length,
            pageSize: pagination.pageSize || limit,
            onPageChange: setPage,
            onPageSizeChange: (newSize) => {
              setLimit(newSize);
              setPage(1);
            },
          }}
        />
      )}

      <MaintenanceLogModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingLog(null);
          onClearModalSignal?.();
        }}
        onSubmit={handleSaveMaintenance}
        initialData={editingLog}
        resources={resources}
        defaultResourceId={initialResourceId}
        loading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Completed Maintenance -> Confirm returning Under Maintenance resource back to Active */}
      <ConfirmDialog
        isOpen={Boolean(reactivatePromptLog)}
        onCancel={() => handleConfirmReactivate(false)}
        onConfirm={() => handleConfirmReactivate(true)}
        title="Return Resource to Active?"
        message={`Maintenance for "${reactivatePromptLog?.resource?.label}" is now Completed, but the resource is still marked Under Maintenance. Should this resource be returned to Active status for bookings?`}
        confirmText="Set Active"
        cancelText="Keep Under Maintenance"
        variant="success"
        loading={statusMutation.isPending}
      />
    </div>
  );
}
