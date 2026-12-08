import { useState } from 'react';
import DataTable from '../../../components/tables/DataTable/DataTable';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import SearchInput from '../../../components/shared/SearchInput';
import CustomSelector from '../../../components/shared/CustomSelector';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import EmptyState from '../../../components/shared/EmptyState';
import Skeleton from '../../../components/shared/Skeleton';
import Pagination from '../../../components/shared/Pagination';
import ViewToggle from '../../../components/shared/ViewToggle';
import { renderResourceIcon } from '../../../components/shared/IconPicker';
import ResourceActionMenu from './ResourceActionMenu';
import ResourceTypeModal from './modals/ResourceTypeModal';
import ResourceTypeDetailModal from './modals/ResourceTypeDetailModal';
import {
  useCreateResourceType,
  useDeleteResourceType,
  useResourceTypes,
  useUpdateResourceType,
  useUpdateResourceTypeStatus,
} from '../hooks/useResources';
import {
  RESOURCE_CATEGORY_LABELS,
  RESOURCE_CATEGORY_OPTIONS,
} from '../utils/resourceHelpers';
import { Edit2, Eye, Layers, Plus, Power, Trash2 } from 'lucide-react';

export default function ResourceTypesTab({
  organizationId,
  canManageTypes = false,
}) {
  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_resource_types_view_mode') || 'list',
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() =>
    (localStorage.getItem('sms_resource_types_view_mode') || 'list') === 'grid' ? 12 : 10,
  );

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setLimit(mode === 'grid' ? 12 : 10);
    setPage(1);
    localStorage.setItem('sms_resource_types_view_mode', mode);
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [detailTypeId, setDetailTypeId] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);

  const { data, isLoading, isFetching } = useResourceTypes(organizationId, {
    search,
    category: category !== 'all' ? category : undefined,
    status: status !== 'all' ? status : undefined,
    page,
    limit,
  });

  const createMutation = useCreateResourceType(organizationId);
  const updateMutation = useUpdateResourceType(organizationId);
  const statusMutation = useUpdateResourceTypeStatus(organizationId);
  const deleteMutation = useDeleteResourceType(organizationId);

  const items = data?.items || [];
  const pagination = data?.pagination || {
    currentPage: page,
    pageSize: limit,
    totalRecords: 0,
    totalPages: 1,
  };

  const handleSave = async (payload) => {
    if (editingType) {
      await updateMutation.mutateAsync({ id: editingType.id, dto: payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const handleToggleStatus = async (row) => {
    const nextStatus = row.status === 'active' ? 'inactive' : 'active';
    await statusMutation.mutateAsync({ id: row.id, status: nextStatus });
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

  const renderRowActions = (row) => {
    const actionItems = [
      {
        label: 'View Details',
        icon: Eye,
        onClick: () => setDetailTypeId(row.id),
      },
      canManageTypes && {
        label: 'Edit Resource Type',
        icon: Edit2,
        onClick: () => {
          setEditingType(row);
          setModalOpen(true);
        },
      },
      canManageTypes && {
        label: row.status === 'active' ? 'Deactivate' : 'Activate',
        icon: Power,
        iconClass: 'text-amber-500',
        disabled: statusMutation.isPending,
        onClick: () => handleToggleStatus(row),
      },
      canManageTypes && {
        label: 'Delete Resource Type',
        icon: Trash2,
        danger: true,
        onClick: () => setDeleteCandidate(row),
      },
    ];

    return (
      <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
        <ResourceActionMenu items={actionItems} ariaLabel={`Actions for ${row.name}`} />
      </div>
    );
  };

  const columns = [
    {
      header: 'Resource Type',
      accessor: 'name',
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0 border border-primary-500/20">
            {renderResourceIcon(row.iconKey, row.category, 'w-4 h-4')}
          </div>
          <div>
            <div className="font-bold text-[var(--text-primary)]">{row.name}</div>
            {row.description && (
              <div className="text-xs text-[var(--text-muted)] line-clamp-1 max-w-xs">
                {row.description}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      header: 'Category',
      accessor: 'category',
      cell: (row) => (
        <Badge variant="neutral" size="small">
          {RESOURCE_CATEGORY_LABELS[row.category] || row.category}
        </Badge>
      ),
    },
    {
      header: 'Physical Resources',
      accessor: 'physicalResourceCount',
      cell: (row) => (
        <span className="font-mono font-bold text-[var(--text-primary)]">
          {row.physicalResourceCount ?? 0}
        </span>
      ),
    },
    {
      header: 'Service Mappings',
      accessor: 'serviceMappingCount',
      cell: (row) => (
        <span className="font-mono text-[var(--text-secondary)]">
          {row.serviceMappingCount ?? 0}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (row) => (
        <Badge variant={row.status === 'active' ? 'success' : 'danger'} size="small">
          {row.status === 'active' ? 'Active' : 'Inactive'}
        </Badge>
      ),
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
      {/* Toolbar */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-64">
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
              placeholder="Search resource types..."
            />
          </div>

          <div className="w-44">
            <CustomSelector
              value={category}
              onChange={(val) => {
                setCategory(val);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Categories' },
                ...RESOURCE_CATEGORY_OPTIONS,
              ]}
              isSearchable={false}
              isClearable={false}
            />
          </div>

          <div className="w-36">
            <CustomSelector
              value={status}
              onChange={(val) => {
                setStatus(val);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              isSearchable={false}
              isClearable={false}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canManageTypes && (
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => {
                setEditingType(null);
                setModalOpen(true);
              }}
            >
              Add Resource Type
            </Button>
          )}
          <ViewToggle value={viewMode} onChange={handleViewModeChange} />
        </div>
      </div>

      {!canManageTypes && (
        <div className="px-4 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-muted)]">
          Resource types are organization-wide definitions managed by Owners and Super Admins (read-only view).
        </div>
      )}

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
              icon={Layers}
              title="No resource types match your filter"
              description={
                search || category !== 'all' || status !== 'all'
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Create organization-wide resource types to categorize rooms, chairs, beds, and equipment.'
              }
              action={
                canManageTypes && (
                  <Button
                    variant="primary"
                    size="small"
                    icon={Plus}
                    onClick={() => {
                      setEditingType(null);
                      setModalOpen(true);
                    }}
                  >
                    Add Resource Type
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
                  onClick={() => setDetailTypeId(row.id)}
                  className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs hover:border-primary-500/50 hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0 border border-primary-500/20">
                          {renderResourceIcon(row.iconKey, row.category, 'w-5 h-5')}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {row.name}
                          </h3>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {RESOURCE_CATEGORY_LABELS[row.category] || row.category}
                          </span>
                        </div>
                      </div>
                      <Badge variant={row.status === 'active' ? 'success' : 'danger'} size="small">
                        {row.status === 'active' ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    {row.description && (
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                        {row.description}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)]">
                        <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Resources
                        </div>
                        <div className="text-sm font-black font-mono text-[var(--text-primary)]">
                          {row.physicalResourceCount ?? 0}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)]">
                        <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Services
                        </div>
                        <div className="text-sm font-black font-mono text-[var(--text-secondary)]">
                          {row.serviceMappingCount ?? 0}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-end">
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
          emptyMessage="No resource types match your filter"
          onRowClick={(row) => setDetailTypeId(row.id)}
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

      <ResourceTypeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        initialData={editingType}
        loading={createMutation.isPending || updateMutation.isPending}
      />

      <ResourceTypeDetailModal
        isOpen={Boolean(detailTypeId)}
        onClose={() => setDetailTypeId(null)}
        organizationId={organizationId}
        resourceTypeId={detailTypeId}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteCandidate)}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Resource Type"
        message={`Delete "${deleteCandidate?.name}"? Types with existing physical resources or service mappings cannot be deleted and should be deactivated instead.`}
        confirmText="Delete"
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
