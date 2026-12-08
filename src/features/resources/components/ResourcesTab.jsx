import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../../../components/tables/DataTable/DataTable';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import SearchInput from '../../../components/shared/SearchInput';
import CustomSelector from '../../../components/shared/CustomSelector';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import Modal from '../../../components/shared/Modal';
import EmptyState from '../../../components/shared/EmptyState';
import Skeleton from '../../../components/shared/Skeleton';
import Pagination from '../../../components/shared/Pagination';
import ViewToggle from '../../../components/shared/ViewToggle';
import { renderResourceIcon } from '../../../components/shared/IconPicker';
import ResourceActionMenu from './ResourceActionMenu';
import ResourceModal from './modals/ResourceModal';
import BulkCreateResourceModal from './modals/BulkCreateResourceModal';
import {
  useBulkCreateResources,
  useCreateResource,
  useDeleteResource,
  useResourcesList,
  useResourceTypes,
  useUpdateResource,
  useUpdateResourceStatus,
} from '../hooks/useResources';
import { RESOURCE_STATUS_META, RESOURCE_STATUS_OPTIONS } from '../utils/resourceHelpers';
import {
  Armchair,
  Building2,
  CalendarOff,
  CopyPlus,
  Edit2,
  Eye,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';

export default function ResourcesTab({
  organizationId,
  branches = [],
  activeBranchId = '',
  allowBranchSelect = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
  canManageMaintenance = false,
  onQuickBlockResource,
  onQuickLogMaintenance,
}) {
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_resources_view_mode') || 'list',
  );
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState(activeBranchId || 'all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() =>
    (localStorage.getItem('sms_resources_view_mode') || 'list') === 'grid' ? 12 : 10,
  );

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setLimit(mode === 'grid' ? 12 : 10);
    setPage(1);
    localStorage.setItem('sms_resources_view_mode', mode);
  };

  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [retireCandidate, setRetireCandidate] = useState(null);
  const [retireConflicts, setRetireConflicts] = useState([]);
  const [maintenancePromptResource, setMaintenancePromptResource] = useState(null);

  const resolvedBranchId = allowBranchSelect
    ? branchFilter !== 'all'
      ? branchFilter
      : ''
    : activeBranchId || branches[0]?.id || '';
  const effectiveBranchParam = resolvedBranchId || undefined;

  const { data: typesData } = useResourceTypes(organizationId, { limit: 100 });
  const resourceTypes = typesData?.items || [];

  const { data, isLoading, isFetching } = useResourcesList(
    organizationId,
    effectiveBranchParam,
    {
      search,
      resourceTypeId: typeFilter !== 'all' ? typeFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      page,
      limit,
    },
  );

  const createMutation = useCreateResource(organizationId);
  const bulkMutation = useBulkCreateResources(organizationId);
  const updateMutation = useUpdateResource(organizationId);
  const statusMutation = useUpdateResourceStatus(organizationId);
  const deleteMutation = useDeleteResource(organizationId);

  const items = data?.items || [];
  const pagination = data?.pagination || {
    currentPage: page,
    pageSize: limit,
    totalRecords: 0,
    totalPages: 1,
  };
  const summary = data?.summary || { active: 0, under_maintenance: 0, retired: 0, total: 0 };

  const handleSaveResource = async (payload) => {
    if (editingResource) {
      await updateMutation.mutateAsync({ id: editingResource.id, dto: payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const handleBulkSave = async (payload) => {
    await bulkMutation.mutateAsync(payload);
  };

  const handleStatusChange = async (resource, nextStatus) => {
    if (nextStatus === resource.status) return;

    if (nextStatus === 'retired') {
      setRetireConflicts([]);
      setRetireCandidate(resource);
      return;
    }

    const res = await statusMutation.mutateAsync({
      id: resource.id,
      dto: { status: nextStatus },
    });

    if (nextStatus === 'under_maintenance' && canManageMaintenance) {
      setMaintenancePromptResource(res?.resource || resource);
    }
  };

  const handleConfirmRetire = async () => {
    if (!retireCandidate) return;
    try {
      await statusMutation.mutateAsync({
        id: retireCandidate.id,
        dto: { status: 'retired' },
      });
      setRetireCandidate(null);
      setRetireConflicts([]);
    } catch (err) {
      const affected =
        err?.details?.affectedAppointments || err?.data?.affectedAppointments || [];
      setRetireConflicts(affected);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await deleteMutation.mutateAsync(deleteCandidate.id);
      setDeleteCandidate(null);
    } catch {
      setDeleteCandidate(null);
    }
  };

  const renderStatusControl = (row) => {
    const meta = RESOURCE_STATUS_META[row.status] || RESOURCE_STATUS_META.active;
    if (!canEdit || row.status === 'retired') {
      return (
        <Badge variant={meta.variant} size="small">
          {meta.label}
        </Badge>
      );
    }

    return (
      <div className="w-40" onClick={(e) => e.stopPropagation()}>
        <CustomSelector
          size="sm"
          value={row.status}
          onChange={(val) => handleStatusChange(row, val)}
          options={RESOURCE_STATUS_OPTIONS}
          isSearchable={false}
          isClearable={false}
        />
      </div>
    );
  };

  const renderRowActions = (row) => {
    const actionItems = [
      {
        label: 'View Details',
        icon: Eye,
        onClick: () => navigate(`/resources/${row.id}`),
      },
      canEdit &&
        row.status !== 'retired' && {
          label: 'Edit Resource',
          icon: Edit2,
          onClick: () => {
            setEditingResource(row);
            setResourceModalOpen(true);
          },
        },
      canEdit &&
        row.status !== 'retired' &&
        onQuickBlockResource && {
          label: 'Block Time',
          icon: CalendarOff,
          iconClass: 'text-amber-500',
          onClick: () => onQuickBlockResource(row),
        },
      canEdit &&
        row.status !== 'retired' &&
        canManageMaintenance &&
        onQuickLogMaintenance && {
          label: 'Log Maintenance',
          icon: Wrench,
          iconClass: 'text-cyan-500',
          onClick: () => onQuickLogMaintenance(row),
        },
      canDelete && {
        label: 'Delete Resource',
        icon: Trash2,
        danger: true,
        onClick: () => setDeleteCandidate(row),
      },
    ];

    return (
      <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
        <ResourceActionMenu items={actionItems} ariaLabel={`Actions for ${row.label}`} />
      </div>
    );
  };

  const columns = [
    {
      header: 'Resource',
      accessor: 'label',
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0 border border-primary-500/20">
            {renderResourceIcon(
              row.resourceType?.iconKey,
              row.resourceType?.category,
              'w-4 h-4',
            )}
          </div>
          <div>
            <div className="font-bold text-[var(--text-primary)]">{row.label}</div>
            {row.notes && (
              <div className="text-[11px] text-[var(--text-muted)] line-clamp-1 max-w-xs">
                {row.notes}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      header: 'Type',
      accessor: 'resourceType',
      cell: (row) => (
        <div className="text-xs font-medium text-[var(--text-primary)]">
          {row.resourceType?.name || '—'}
        </div>
      ),
    },
    {
      header: 'Branch',
      accessor: 'branch',
      cell: (row) => (
        <div className="text-xs text-[var(--text-secondary)]">
          {row.branch?.name || '—'}
          {row.branch?.code ? ` (${row.branch.code})` : ''}
        </div>
      ),
    },
    {
      header: 'Capacity',
      accessor: 'capacity',
      cell: (row) => (
        <Badge variant="neutral" size="small">
          {row.capacity} {row.capacity === 1 ? 'slot' : 'slots'}
        </Badge>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (row) => renderStatusControl(row),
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
      {/* Status Summary Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="neutral" size="medium">
          Total: {summary.total}
        </Badge>
        <Badge variant="success" size="medium">
          Active: {summary.active}
        </Badge>
        <Badge variant="warning" size="medium">
          Under Maintenance: {summary.under_maintenance}
        </Badge>
        <Badge variant="danger" size="medium">
          Retired: {summary.retired}
        </Badge>
      </div>

      {/* Filters & Actions */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-60">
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
              placeholder="Search resources..."
            />
          </div>

          {allowBranchSelect && branches.length > 0 && (
            <div className="w-48">
              <CustomSelector
                value={branchFilter}
                onChange={(val) => {
                  setBranchFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Permitted Branches' },
                  ...branches.map((b) => ({ value: b.id, label: b.name })),
                ]}
                isSearchable={false}
                isClearable={false}
              />
            </div>
          )}

          <div className="w-44">
            <CustomSelector
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Resource Types' },
                ...resourceTypes.map((t) => ({ value: t.id, label: t.name })),
              ]}
              isSearchable={false}
              isClearable={false}
            />
          </div>

          <div className="w-40">
            <CustomSelector
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Statuses' },
                ...RESOURCE_STATUS_OPTIONS,
              ]}
              isSearchable={false}
              isClearable={false}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <>
              <Button
                variant="outline"
                icon={CopyPlus}
                onClick={() => setBulkModalOpen(true)}
              >
                Bulk Add
              </Button>
              <Button
                variant="primary"
                icon={Plus}
                onClick={() => {
                  setEditingResource(null);
                  setResourceModalOpen(true);
                }}
              >
                Add Resource
              </Button>
            </>
          )}
          <ViewToggle value={viewMode} onChange={handleViewModeChange} />
        </div>
      </div>

      {viewMode === 'grid' ? (
        isLoading && items.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, idx) => (
              <Skeleton key={idx} className="h-52 w-full rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
            <EmptyState
              icon={Armchair}
              title="No physical resources registered"
              description={
                search || typeFilter !== 'all' || statusFilter !== 'all'
                  ? 'No resources match your current filters.'
                  : 'Create physical chairs, rooms, beds, or stations for this branch.'
              }
              action={
                canCreate && (
                  <Button
                    variant="primary"
                    size="small"
                    icon={Plus}
                    onClick={() => {
                      setEditingResource(null);
                      setResourceModalOpen(true);
                    }}
                  >
                    Add Resource
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {items.map((row) => (
                <div
                  key={row.id}
                  onClick={() => navigate(`/resources/${row.id}`)}
                  className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs hover:border-primary-500/50 hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0 border border-primary-500/20">
                          {renderResourceIcon(
                            row.resourceType?.iconKey,
                            row.resourceType?.category,
                            'w-5 h-5',
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {row.label}
                          </h3>
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {row.resourceType?.name || 'Resource'}
                          </p>
                        </div>
                      </div>
                      <Badge variant="neutral" size="small">
                        {row.capacity} {row.capacity === 1 ? 'slot' : 'slots'}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <Building2 size={13} className="text-primary-500 shrink-0" />
                      <span className="truncate">
                        {row.branch?.name || '—'}
                        {row.branch?.code ? ` (${row.branch.code})` : ''}
                      </span>
                    </div>

                    {row.notes && (
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                        {row.notes}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[var(--border-color)] flex items-center justify-between gap-2">
                    <div onClick={(e) => e.stopPropagation()}>
                      {renderStatusControl(row)}
                    </div>
                    {renderRowActions(row)}
                  </div>
                </div>
              ))}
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
          emptyMessage="No physical resources registered"
          onRowClick={(row) => navigate(`/resources/${row.id}`)}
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

      <ResourceModal
        isOpen={resourceModalOpen}
        onClose={() => setResourceModalOpen(false)}
        onSubmit={handleSaveResource}
        initialData={editingResource}
        resourceTypes={resourceTypes}
        branches={branches}
        defaultBranchId={resolvedBranchId || activeBranchId}
        allowBranchSelect={allowBranchSelect}
        loading={createMutation.isPending || updateMutation.isPending}
      />

      <BulkCreateResourceModal
        isOpen={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        onSubmit={handleBulkSave}
        resourceTypes={resourceTypes}
        branches={branches}
        defaultBranchId={resolvedBranchId || activeBranchId}
        allowBranchSelect={allowBranchSelect}
        loading={bulkMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteCandidate)}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Resource"
        message={`Delete "${deleteCandidate?.label}"? Resources with historical bookings or active maintenance records cannot be deleted and should be Retired instead.`}
        confirmText="Delete Resource"
        variant="danger"
        loading={deleteMutation.isPending}
      />

      {/* Retire confirmation + appointment conflict display */}
      <Modal
        isOpen={Boolean(retireCandidate)}
        onClose={() => {
          setRetireCandidate(null);
          setRetireConflicts([]);
        }}
        title={`Retire "${retireCandidate?.label}"?`}
        size="small"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="secondary"
              onClick={() => {
                setRetireCandidate(null);
                setRetireConflicts([]);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={statusMutation.isPending}
              onClick={handleConfirmRetire}
            >
              Confirm Retire
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <p>
            Retiring a resource is permanent. It removes{' '}
            <strong>{retireCandidate?.label}</strong> from all future bookings while preserving historical records.
          </p>
          {retireConflicts.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 space-y-1.5">
              <div className="font-bold">
                Retirement blocked: {retireConflicts.length} future appointment(s) must be reassigned first:
              </div>
              <ul className="list-disc pl-4 font-mono text-[11px]">
                {retireConflicts.map((c, i) => (
                  <li key={i}>
                    {c.appointmentDate} {c.startTime}–{c.endTime} ({c.customerName || c.appointmentId})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>

      {/* Under Maintenance -> Offer to log maintenance event */}
      <ConfirmDialog
        isOpen={Boolean(maintenancePromptResource)}
        onCancel={() => setMaintenancePromptResource(null)}
        onConfirm={() => {
          const target = maintenancePromptResource;
          setMaintenancePromptResource(null);
          onQuickLogMaintenance?.(target);
        }}
        title="Log Maintenance Reason?"
        message={`"${maintenancePromptResource?.label}" is now Under Maintenance. Would you like to create a maintenance log for this resource now?`}
        confirmText="Log Maintenance"
        cancelText="Later"
        variant="warning"
      />
    </div>
  );
}
