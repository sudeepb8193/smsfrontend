import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Eye,
  Globe,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge } from '../../../components/shared/Badge';
import { Button } from '../../../components/shared/Button';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { EmptyState } from '../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { Input } from '../../../components/shared/Input';
import { Pagination } from '../../../components/shared/Pagination';
import { Skeleton } from '../../../components/shared/Skeleton';
import { ViewToggle } from '../../../components/shared/ViewToggle';
import { useDebounce } from '../../../hooks/useDebounce';
import { usePermission } from '../../../hooks/usePermission';
import { useBranch } from '../../branch/context/BranchContext';
import { AddonActionMenu } from '../components/AddonActionMenu';
import { AddonFormModal } from '../components/AddonFormModal';
import { AddonTypeSelectModal } from '../components/AddonTypeSelectModal';
import {
  useAddonsList,
  useCreateAddon,
  useDeleteAddon,
  useUpdateAddon,
  useUpdateAddonStatus,
} from '../hooks/useAddons';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../utils/addonValidation';

export default function AddonListPage() {
  const navigate = useNavigate();
  const { can } = usePermission();
  const { currentBranch } = useBranch();

  const canCreate = can('addons.create');
  const canEdit = can('addons.edit');
  const canDelete = can('addons.delete');

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_addons_view_mode') || 'list',
  );
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() => (viewMode === 'grid' ? 12 : 10));
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showTypeSelect, setShowTypeSelect] = useState(false);
  const [selectedCreateType, setSelectedCreateType] = useState(null);
  const [editingAddon, setEditingAddon] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deactivateSuggestionTarget, setDeactivateSuggestionTarget] =
    useState(null);

  const { data, isLoading, isError, error, refetch } = useAddonsList({
    page,
    limit,
    search: debouncedSearch,
    addonType: typeFilter,
    status: statusFilter,
    branchId: currentBranch?.id || undefined,
  });

  const createMutation = useCreateAddon({
    onSuccess: () => setSelectedCreateType(null),
  });
  const updateMutation = useUpdateAddon(editingAddon?.id, {
    onSuccess: () => setEditingAddon(null),
  });
  const statusMutation = useUpdateAddonStatus({
    onSuccess: () => setDeactivateSuggestionTarget(null),
  });
  const deleteMutation = useDeleteAddon({
    onSuccess: () => setDeleteTarget(null),
    onError: (err) => {
      if (err?.code === 'CANNOT_DELETE_REFERENCED_ADDON' && deleteTarget) {
        setDeactivateSuggestionTarget(deleteTarget);
        setDeleteTarget(null);
      }
    },
  });

  const addons = data?.items || [];
  const total = data?.total ?? addons.length;
  const totalPages =
    data?.totalPages ?? Math.max(1, Math.ceil(total / limit));
  const hasFilters = Boolean(searchInput || typeFilter || statusFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setTypeFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const buildRowActions = (addon) => [
    {
      label: 'View Details',
      icon: Eye,
      iconClass: 'text-primary-500',
      onClick: () => navigate(`/addons/${addon.id}`),
    },
    canEdit && {
      label: 'Edit Add-on',
      icon: Pencil,
      iconClass: 'text-primary-500',
      onClick: () => setEditingAddon(addon),
    },
    canEdit && {
      label: addon.status === 'active' ? 'Deactivate' : 'Activate',
      icon: RefreshCw,
      iconClass: 'text-amber-500',
      onClick: () =>
        statusMutation.mutate({
          id: addon.id,
          status: addon.status === 'active' ? 'inactive' : 'active',
        }),
    },
    canDelete && {
      label: 'Delete Add-on',
      icon: Trash2,
      danger: true,
      iconClass: 'text-rose-500',
      onClick: () => setDeleteTarget(addon),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Add-on Management
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Optional service extras and checkout product upsells with compatible service rules, branch availability, and independent commissions.
          </p>
        </div>

        {canCreate && (
          <Button
            variant="primary"
            icon={Plus}
            data-testid="add-new-addon-btn"
            onClick={() => setShowTypeSelect(true)}
            className="shadow-sm"
          >
            Add New
          </Button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <Input
              placeholder="Search add-ons by name, slug, or description..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search className="w-4 h-4 text-[var(--text-muted)]" />}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-3 shrink-0">
            <div className="lg:w-[175px]">
              <CustomSelector
                options={[
                  { value: '', label: 'All Types' },
                  { value: 'service_addon', label: 'Service Add-ons' },
                  { value: 'product_addon', label: 'Product Add-ons' },
                ]}
                value={typeFilter}
                onChange={(val) => {
                  setTypeFilter(val || '');
                  setPage(1);
                }}
                isSearchable={false}
                placeholder="Type"
              />
            </div>

            <div className="lg:w-[155px]">
              <CustomSelector
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val || '');
                  setPage(1);
                }}
                isSearchable={false}
                placeholder="Status"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-10 h-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-primary-500 bg-[var(--bg-input)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-color)] rounded-xl transition-all cursor-pointer shrink-0"
                title="Reset filters"
                aria-label="Reset filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

            <ViewToggle
              value={viewMode}
              onChange={(v) => {
                setViewMode(v);
                setLimit(v === 'grid' ? 12 : 10);
                setPage(1);
                localStorage.setItem('sms_addons_view_mode', v);
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Content States */}
      {isLoading ? (
        <div className="p-6 space-y-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <ErrorMessage
          message={error?.message || 'Unable to load add-ons.'}
          onRetry={refetch}
        />
      ) : addons.length === 0 ? (
        <div className="py-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <EmptyState
            icon={Sparkles}
            title="No add-ons found"
            description={
              hasFilters || currentBranch
                ? 'No add-ons match your current filters or selected branch.'
                : 'Create your first Service Add-on or Product Add-on to offer booking and checkout upsells.'
            }
            action={
              canCreate && (
                <Button
                  variant="primary"
                  size="small"
                  icon={Plus}
                  onClick={() => setShowTypeSelect(true)}
                >
                  Create First Add-on
                </Button>
              )
            }
          />
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {addons.map((addon) => {
            const isService = addon.addonType === 'service_addon';
            return (
              <div
                key={addon.id}
                onClick={() => navigate(`/addons/${addon.id}`)}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden shadow-sm hover:border-primary-500/50 hover:shadow-md transition-all flex flex-col justify-between cursor-pointer group"
              >
                <div className="relative aspect-[16/10] bg-[var(--bg-app)] overflow-hidden">
                  {addon.imageUrl ? (
                    <img
                      src={addon.imageUrl}
                      alt={addon.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-primary-500/40">
                      {isService ? (
                        <Sparkles className="w-8 h-8" />
                      ) : (
                        <Package className="w-8 h-8" />
                      )}
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                    <Badge
                      variant={addon.status === 'active' ? 'success' : 'warning'}
                      size="small"
                    >
                      {addon.status}
                    </Badge>
                    <AddonActionMenu items={buildRowActions(addon)} />
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={isService ? 'primary' : 'secondary'}
                      size="small"
                    >
                      {isService ? 'Service' : 'Product'}
                    </Badge>
                    {addon.hasDiscontinuedProductWarning && (
                      <AlertTriangle
                        className="w-4 h-4 text-amber-500"
                        title="Linked product is discontinued"
                      />
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {addon.name}
                    </h3>
                    <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                      /{addon.slug}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)] text-xs">
                    <span className="font-bold text-[var(--text-primary)]">
                      {formatCurrency(addon.priceAmount)}
                    </span>
                    <span className="text-[var(--text-muted)] flex items-center gap-1">
                      {isService ? (
                        <>
                          <Clock className="w-3.5 h-3.5 text-primary-500" />
                          {formatDurationMinutes(addon.durationMinutes)}
                        </>
                      ) : (
                        'Product Upsell'
                      )}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--bg-app)] text-[var(--text-muted)] border-b border-[var(--border-color)] uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Add-on</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {addons.map((addon) => {
                  const isService = addon.addonType === 'service_addon';
                  return (
                    <tr
                      key={addon.id}
                      onClick={() => navigate(`/addons/${addon.id}`)}
                      className="hover:bg-[var(--bg-app)] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden shrink-0 flex items-center justify-center">
                            {addon.imageUrl ? (
                              <img
                                src={addon.imageUrl}
                                alt={addon.name}
                                className="w-full h-full object-cover"
                              />
                            ) : isService ? (
                              <Sparkles className="w-4 h-4 text-primary-500" />
                            ) : (
                              <Package className="w-4 h-4 text-primary-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-[var(--text-primary)] truncate">
                                {addon.name}
                              </span>
                              {addon.onlineBookingEnabled && (
                                <Globe
                                  className="w-3.5 h-3.5 text-emerald-500 shrink-0"
                                  title="Online Booking Enabled"
                                />
                              )}
                              {addon.hasDiscontinuedProductWarning && (
                                <AlertTriangle
                                  className="w-3.5 h-3.5 text-amber-500 shrink-0"
                                  title="Linked product discontinued"
                                />
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                              /{addon.slug} ·{' '}
                              {addon.isUniversalServiceMapping
                                ? 'All services'
                                : `${addon.serviceMappingsCount} service(s)`}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <Badge
                          variant={isService ? 'primary' : 'secondary'}
                          size="small"
                        >
                          {isService ? 'Service Add-on' : 'Product Add-on'}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]">
                        {formatCurrency(addon.priceAmount)}
                      </td>

                      <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                        {isService ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-primary-500" />
                            {formatDurationMinutes(addon.durationMinutes)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            addon.status === 'active' ? 'success' : 'warning'
                          }
                          size="small"
                        >
                          {addon.status === 'active' ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <AddonActionMenu items={buildRowActions(addon)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Backend Pagination */}
      {!isLoading && !isError && total > 0 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          pageSize={limit}
          totalItems={total}
          onPageChange={setPage}
          onPageSizeChange={(newSize) => {
            setLimit(newSize);
            setPage(1);
          }}
        />
      )}

      {/* Type Choice Modal before Creation Form */}
      <AddonTypeSelectModal
        isOpen={showTypeSelect}
        onClose={() => setShowTypeSelect(false)}
        onSelectType={(type) => {
          setShowTypeSelect(false);
          setSelectedCreateType(type);
        }}
      />

      {/* Create Add-on Modal */}
      <AddonFormModal
        isOpen={Boolean(selectedCreateType)}
        onClose={() => setSelectedCreateType(null)}
        addonType={selectedCreateType || 'service_addon'}
        isLoading={createMutation.isPending}
        onSubmit={(payload) => createMutation.mutateAsync(payload)}
      />

      {/* Edit Add-on Modal */}
      <AddonFormModal
        isOpen={Boolean(editingAddon)}
        onClose={() => setEditingAddon(null)}
        initialData={editingAddon}
        isLoading={updateMutation.isPending}
        onSubmit={(payload) => updateMutation.mutateAsync(payload)}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete Add-on"
        message={`Delete "${deleteTarget?.name}"? Deletion is permitted only if no historical appointments or invoice line items reference this add-on.`}
        confirmText="Delete Add-on"
      />

      {/* Offer Deactivation when referenced by historical transactions */}
      <ConfirmDialog
        isOpen={Boolean(deactivateSuggestionTarget)}
        onClose={() => setDeactivateSuggestionTarget(null)}
        onConfirm={() =>
          statusMutation.mutate({
            id: deactivateSuggestionTarget.id,
            status: 'inactive',
          })
        }
        loading={statusMutation.isPending}
        variant="warning"
        title="Add-on Referenced by Transactions"
        message={`"${deactivateSuggestionTarget?.name}" is referenced by existing appointments or invoice line items and cannot be deleted. Would you like to set its status to INACTIVE instead?`}
        confirmText="Set Inactive"
      />
    </div>
  );
}
