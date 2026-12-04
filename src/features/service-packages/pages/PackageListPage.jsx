import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Eye,
  Layers,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Badge } from '../../../components/shared/Badge';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { Pagination } from '../../../components/shared/Pagination';
import { Skeleton } from '../../../components/shared/Skeleton';
import { EmptyState } from '../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog';
import { ViewToggle } from '../../../components/shared/ViewToggle';
import { Toggle } from '../../../components/shared/Toggle';
import { useDebounce } from '../../../hooks/useDebounce';
import { usePermission } from '../../../hooks/usePermission';
import { useBranch } from '../../branch/context/BranchContext';
import {
  useDeleteServicePackage,
  useExpiringPackages,
  useServicePackages,
  useUpdatePackageStatus,
} from '../hooks/useServicePackages';
import { PackageSavingsBadge } from '../components/PackageSavingsBadge';
import { PackageCreateModal } from '../components/PackageCreateModal';
import { PackageEditModal } from '../components/PackageEditModal';
import { PackageActionMenu } from '../components/PackageActionMenu';
import { SellPackageModal } from '../components/SellPackageModal';
import { formatCurrency, formatDurationMinutes } from '../utils/packageValidation';

export default function PackageListPage() {
  const navigate = useNavigate();
  const { can } = usePermission();
  const { currentBranch } = useBranch();
  const effectiveBranchId = currentBranch?.id || '';

  const canCreate = can('service_packages.create');
  const canEdit = can('service_packages.edit');
  const canDelete = can('service_packages.delete');
  const canSell = can('service_packages.sell');
  const canViewPurchases = can('service_packages.purchase_history');

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_service_packages_view_mode') || 'list',
  );

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() => (viewMode === 'grid' ? 12 : 10));
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [usageLimitFilter, setUsageLimitFilter] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editTargetId, setEditTargetId] = useState(null);
  const [sellTarget, setSellTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading, isError, error, refetch } = useServicePackages({
    page,
    limit,
    search: debouncedSearch,
    status: statusFilter,
    usageLimitType: usageLimitFilter,
    branchId: effectiveBranchId || undefined,
  });

  const { data: expiringData } = useExpiringPackages(
    { days: 7, limit: 1, branchId: effectiveBranchId || undefined },
    { enabled: canViewPurchases },
  );

  const statusMutation = useUpdatePackageStatus();
  const deleteMutation = useDeleteServicePackage();

  const buildPackageActionItems = (pkg) => [
    {
      label: 'View Details',
      icon: Eye,
      iconClass: 'text-primary-500',
      onClick: () => navigate(`/service-packages/${pkg.id}`),
    },
    canEdit && {
      label: 'Edit Package',
      icon: Pencil,
      iconClass: 'text-primary-500',
      onClick: () => setEditTargetId(pkg.id),
    },
    canSell &&
      pkg.status === 'active' && {
        label: 'Sell Package',
        icon: ShoppingBag,
        iconClass: 'text-emerald-500',
        onClick: () => setSellTarget(pkg),
      },
    canEdit && {
      label: pkg.status === 'active' ? 'Deactivate' : 'Activate',
      icon: RefreshCw,
      iconClass: 'text-amber-500',
      onClick: () =>
        statusMutation.mutate({
          id: pkg.id,
          status: pkg.status === 'active' ? 'inactive' : 'active',
        }),
    },
    canDelete && {
      label: 'Delete Package',
      icon: Trash2,
      danger: true,
      iconClass: 'text-rose-500',
      onClick: () => setDeleteTarget(pkg),
    },
  ];

  const packages = data?.items || data?.data || [];
  const total = data?.total ?? packages.length;
  const totalPages = data?.totalPages ?? Math.max(1, Math.ceil(total / limit));
  const expiringCount = expiringData?.total ?? 0;

  const hasFilters = Boolean(searchInput || statusFilter || usageLimitFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setUsageLimitFilter('');
    setPage(1);
  };

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'active', label: 'Active Only' },
    { value: 'inactive', label: 'Inactive Only' },
  ];

  const usageOptions = [
    { value: '', label: 'All Usage Modes' },
    { value: 'fixed_count', label: 'Fixed Sessions' },
    { value: 'unlimited_within_validity', label: 'Unlimited Validity' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Service Packages
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Bundled treatments, multi-session packages, branch availability overrides, and customer balance tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canViewPurchases && (
            <Button
              type="button"
              variant="secondary"
              icon={Users}
              onClick={() => navigate('/service-packages/purchases')}
            >
              Purchases & Redemptions
            </Button>
          )}
          {canCreate && (
            <Button
              type="button"
              variant="primary"
              icon={Plus}
              onClick={() => setShowCreateModal(true)}
              className="shadow-sm"
            >
              Create Package
            </Button>
          )}
        </div>
      </div>

      {/* Expiring Soon Alert Banner */}
      {canViewPurchases && expiringCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3.5 text-xs text-amber-600 dark:text-amber-300">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            <span>
              <strong>{expiringCount}</strong> active customer package purchase(s) are expiring within 7 days.
            </span>
          </div>
          <Button
            type="button"
            variant="warning"
            size="small"
            onClick={() => navigate('/service-packages/expiring')}
          >
            Review Expiring Packages
          </Button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <Input
              placeholder="Search packages by name, slug, or description..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              icon={Search}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-3 shrink-0">
            <div className="lg:w-[155px]">
              <CustomSelector
                options={statusOptions}
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
                placeholder="Status"
                isSearchable={false}
              />
            </div>

            <div className="lg:w-[175px]">
              <CustomSelector
                options={usageOptions}
                value={usageLimitFilter}
                onChange={(val) => {
                  setUsageLimitFilter(val);
                  setPage(1);
                }}
                placeholder="Usage Mode"
                isSearchable={false}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-10 h-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-primary-500 bg-[var(--bg-input)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-color)] rounded-xl transition-all cursor-pointer shrink-0"
                title="Reset all filters"
                aria-label="Reset all filters"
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
                localStorage.setItem('sms_service_packages_view_mode', v);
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
          message={
            error?.response?.data?.error?.message ||
            error?.response?.data?.message ||
            'Unable to load service packages.'
          }
          onRetry={refetch}
        />
      ) : packages.length === 0 ? (
        <div className="py-12 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-6">
          <EmptyState
            icon={Package}
            title="No service packages found"
            description={
              hasFilters
                ? 'No service packages match your active filter criteria. Try adjusting or clearing filters.'
                : 'Create your first bundled salon package to offer multi-session treatments and bundle savings.'
            }
            action={
              canCreate && !hasFilters ? (
                <Button
                  type="button"
                  variant="primary"
                  size="small"
                  icon={Plus}
                  onClick={() => setShowCreateModal(true)}
                >
                  Create First Package
                </Button>
              ) : null
            }
          />
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              onClick={() => navigate(`/service-packages/${pkg.id}`)}
              className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden shadow-sm hover:border-primary-500/50 hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="relative aspect-[16/10] bg-[var(--bg-app)] overflow-hidden">
                  {pkg.imageUrl ? (
                    <img
                      src={pkg.imageUrl}
                      alt={pkg.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-primary-500/40">
                      <Package className="w-8 h-8" />
                    </div>
                  )}

                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
                    <Badge
                      variant={pkg.status === 'active' ? 'success' : 'warning'}
                      size="small"
                      className="shadow-sm"
                    >
                      {pkg.status}
                    </Badge>

                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/65 text-white backdrop-blur-md">
                      {pkg.availableEverywhere
                        ? 'All Branches'
                        : `${pkg.enabledBranchCount} Branch(es)`}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h4 className="font-bold text-sm text-[var(--text-primary)] group-hover:text-primary-500 transition-colors line-clamp-1">
                      {pkg.name}
                    </h4>
                    <p className="text-[11px] text-[var(--text-muted)] font-mono truncate">
                      /{pkg.slug}
                    </p>
                    {pkg.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2">
                        {pkg.description}
                      </p>
                    )}
                  </div>

                  <PackageSavingsBadge metrics={pkg.metrics} size="small" />

                  <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-[var(--text-primary)] font-mono">
                        {formatCurrency(pkg.packagePriceAmount)}
                      </div>
                      {pkg.metrics?.catalogValueAmount > pkg.packagePriceAmount && (
                        <span className="text-[10px] text-[var(--text-muted)] line-through">
                          {formatCurrency(pkg.metrics.catalogValueAmount)}
                        </span>
                      )}
                    </div>

                    <div className="text-right text-[11px] text-[var(--text-secondary)] font-medium">
                      <span className="flex items-center justify-end gap-1">
                        <Layers className="w-3 h-3 text-primary-500" />
                        {pkg.usageLimitType === 'unlimited_within_validity'
                          ? 'Unlimited'
                          : `${pkg.metrics?.totalSessionsIncluded ?? 0} sessions`}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] block">
                        {pkg.validityType === 'fixed_date'
                          ? `Until ${pkg.fixedExpiryDate}`
                          : `${pkg.validityDays}d validity`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="px-4 py-2.5 bg-[var(--bg-app)] border-t border-[var(--border-color)] flex items-center justify-between gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1.5">
                  {canSell && pkg.status === 'active' && (
                    <Button
                      type="button"
                      variant="primary"
                      size="small"
                      icon={ShoppingBag}
                      onClick={() => setSellTarget(pkg)}
                    >
                      Sell
                    </Button>
                  )}
                </div>

                <PackageActionMenu
                  items={buildPackageActionItems(pkg)}
                  ariaLabel={`Actions for ${pkg.name}`}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* LIST / TABLE VIEW */
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Package</th>
                  <th className="py-3 px-4">Selling Price</th>
                  <th className="py-3 px-4">Savings</th>
                  <th className="py-3 px-4">Sessions & Usage</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4">Active Sales</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
                {packages.map((pkg) => (
                  <tr
                    key={pkg.id}
                    onClick={() => navigate(`/service-packages/${pkg.id}`)}
                    className="hover:bg-[var(--bg-app)] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-bold text-[var(--text-primary)]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden shrink-0 flex items-center justify-center">
                          {pkg.imageUrl ? (
                            <img
                              src={pkg.imageUrl}
                              alt={pkg.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-primary-500/70" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--text-primary)] hover:text-primary-500 transition-colors truncate">
                            {pkg.name}
                          </div>
                          <span className="text-[10px] text-[var(--text-muted)] font-mono">
                            /{pkg.slug}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)] whitespace-nowrap">
                      <div>{formatCurrency(pkg.packagePriceAmount)}</div>
                      {pkg.metrics?.catalogValueAmount > pkg.packagePriceAmount && (
                        <span className="text-[10px] text-[var(--text-muted)] line-through font-sans font-normal">
                          {formatCurrency(pkg.metrics.catalogValueAmount)}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PackageSavingsBadge metrics={pkg.metrics} size="small" />
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {pkg.usageLimitType === 'unlimited_within_validity'
                          ? `Unlimited (${pkg.itemCount} svc)`
                          : `${pkg.metrics?.totalSessionsIncluded ?? 0} sessions (${pkg.itemCount} svc)`}
                      </div>
                      {pkg.metrics?.estimatedTotalDurationMinutes > 0 && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {formatDurationMinutes(pkg.metrics.estimatedTotalDurationMinutes)}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-primary-500" />
                        {pkg.validityType === 'fixed_date'
                          ? pkg.fixedExpiryDate
                          : `${pkg.validityDays} days`}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {pkg.availableEverywhere ? (
                        <Badge variant="success" size="small">
                          All Branches
                        </Badge>
                      ) : (
                        <Badge variant="warning" size="small">
                          <Building2 className="w-3 h-3" />
                          {pkg.enabledBranchCount} Branch(es)
                        </Badge>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)]">
                      {pkg.activeCustomerPurchasesCount}
                    </td>

                    <td
                      className="py-3.5 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canEdit ? (
                        <Toggle
                          size="sm"
                          checked={pkg.status === 'active'}
                          disabled={statusMutation.isPending}
                          onChange={(checked) =>
                            statusMutation.mutate({
                              id: pkg.id,
                              status: checked ? 'active' : 'inactive',
                            })
                          }
                        />
                      ) : (
                        <Badge
                          variant={pkg.status === 'active' ? 'success' : 'warning'}
                          size="small"
                        >
                          {pkg.status}
                        </Badge>
                      )}
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <PackageActionMenu
                        items={buildPackageActionItems(pkg)}
                        ariaLabel={`Actions for ${pkg.name}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Server-Side Pagination */}
      {total > 0 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(val) => {
            setLimit(val);
            setPage(1);
          }}
          pageSizeOptions={[10, 25, 50, 100]}
          direction="top"
        />
      )}

      <PackageCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={() => refetch()}
      />

      <PackageEditModal
        isOpen={Boolean(editTargetId)}
        packageId={editTargetId}
        onClose={() => setEditTargetId(null)}
        onUpdated={() => refetch()}
      />

      <SellPackageModal
        isOpen={Boolean(sellTarget)}
        pkg={sellTarget}
        onClose={() => setSellTarget(null)}
        onSold={() => refetch()}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteMutation.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Service Package"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Packages with active customer purchases cannot be deleted and should be deactivated instead.`
            : ''
        }
        confirmText="Delete Package"
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
