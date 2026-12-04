import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckSquare,
  Eye,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Badge } from '../../../components/shared/Badge';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { Pagination } from '../../../components/shared/Pagination';
import { Skeleton } from '../../../components/shared/Skeleton';
import { EmptyState } from '../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { ViewToggle } from '../../../components/shared/ViewToggle';
import { useDebounce } from '../../../hooks/useDebounce';
import { usePermission } from '../../../hooks/usePermission';
import { useBranch } from '../../branch/context/BranchContext';
import {
  useExpiringPackages,
  usePackagePurchases,
  useReconcileExpiry,
} from '../hooks/useServicePackages';
import { PurchaseDetailModal } from '../components/PurchaseDetailModal';
import { RedeemPackageModal } from '../components/RedeemPackageModal';
import { PackageActionMenu } from '../components/PackageActionMenu';
import { formatCurrency } from '../utils/packageValidation';

const STATUS_VARIANTS = {
  active: 'success',
  fully_used: 'neutral',
  expired: 'warning',
  cancelled: 'danger',
};

const STATUS_LABELS = {
  active: 'Active',
  fully_used: 'Fully Used',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

export default function PackagePurchasesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const isExpiringRoute = location.pathname.endsWith('/expiring');
  const { can } = usePermission();
  const { currentBranch } = useBranch();
  const effectiveBranchId = currentBranch?.id || '';

  const canRedeem = can('service_packages.redeem');

  const [tabOverride, setTabOverride] = useState(null);
  const tab = tabOverride ?? (isExpiringRoute ? 'expiring' : 'all');

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_package_purchases_view_mode') || 'list',
  );

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() => (viewMode === 'grid' ? 12 : 10));
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [expiringDays, setExpiringDays] = useState('7');

  const [selectedPurchaseId, setSelectedPurchaseId] = useState(null);
  const [redeemPurchase, setRedeemPurchase] = useState(null);

  const purchasesQuery = usePackagePurchases(
    {
      page,
      limit,
      search: debouncedSearch,
      status: statusFilter,
      branchId: effectiveBranchId || undefined,
    },
    { enabled: tab === 'all' },
  );

  const expiringQuery = useExpiringPackages(
    {
      page,
      limit,
      days: Number(expiringDays),
      branchId: effectiveBranchId || undefined,
    },
    { enabled: tab === 'expiring' },
  );

  const reconcileMutation = useReconcileExpiry();

  const buildPurchaseActionItems = (p, itemList, statusKey) => [
    {
      label: 'View Ledger',
      icon: Eye,
      iconClass: 'text-primary-500',
      onClick: () => setSelectedPurchaseId(p.id),
    },
    canRedeem &&
      (statusKey === 'active' || tab === 'expiring') && {
        label: 'Redeem Session',
        icon: CheckSquare,
        iconClass: 'text-emerald-500',
        onClick: () => setRedeemPurchase({ ...p, items: itemList }),
      },
  ];

  const activeQuery = tab === 'expiring' ? expiringQuery : purchasesQuery;
  const rows = activeQuery.data?.items || activeQuery.data?.data || [];
  const total = activeQuery.data?.total ?? rows.length;
  const totalPages = activeQuery.data?.totalPages ?? Math.max(1, Math.ceil(total / limit));

  const tabs = [
    { id: 'all', label: 'All Customer Purchases', icon: Users },
    { id: 'expiring', label: 'Expiring Soon Alerts', icon: CalendarClock },
  ];

  const statusOptions = [
    { value: '', label: 'All Purchase Statuses' },
    { value: 'active', label: 'Active' },
    { value: 'fully_used', label: 'Fully Used' },
    { value: 'expired', label: 'Expired' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  const expiringWindowOptions = [
    { value: '7', label: 'Expiring within 7 days' },
    { value: '14', label: 'Expiring within 14 days' },
    { value: '30', label: 'Expiring within 30 days' },
  ];

  const hasFilters = Boolean(searchInput || statusFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => navigate('/service-packages')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-primary-500 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Service Packages
          </button>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Customer Package Purchases & Alerts
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Track purchased bundles, redeem sessions, manage audited reversals, and outreach near-expiry packages.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          icon={RefreshCw}
          loading={reconcileMutation.isPending}
          onClick={() => reconcileMutation.mutate()}
        >
          Sync Overdue Expiries
        </Button>
      </div>

      {/* Mode Switch Tabs */}
      <UnderlineTabs
        tabs={tabs}
        activeTab={tab}
        onChange={(nextTab) => {
          setTabOverride(nextTab);
          setPage(1);
        }}
        showBorder
      />

      {/* Filter Toolbar */}
      <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {tab === 'all' ? (
            <>
              <div className="flex-1 min-w-[200px]">
                <Input
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search customer, phone, or package..."
                  icon={Search}
                />
              </div>

              <div className="lg:w-[190px] shrink-0">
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
            </>
          ) : (
            <div className="flex-1 max-w-xs">
              <CustomSelector
                options={expiringWindowOptions}
                value={expiringDays}
                onChange={(val) => {
                  setExpiringDays(val || '7');
                  setPage(1);
                }}
                placeholder="Expiry Window"
                isSearchable={false}
                isClearable={false}
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 shrink-0 ml-auto">
            {tab === 'all' && hasFilters && (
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
                localStorage.setItem('sms_package_purchases_view_mode', v);
              }}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {activeQuery.isLoading ? (
        <div className="p-6 space-y-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : activeQuery.isError ? (
        <ErrorMessage
          message={
            activeQuery.error?.response?.data?.error?.message ||
            activeQuery.error?.response?.data?.message ||
            'Unable to load customer package purchases.'
          }
          onRetry={activeQuery.refetch}
        />
      ) : rows.length === 0 ? (
        <div className="py-12 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] px-6">
          <EmptyState
            icon={tab === 'expiring' ? CalendarClock : Users}
            title={
              tab === 'expiring'
                ? 'No packages expiring soon'
                : 'No customer purchases found'
            }
            description={
              tab === 'expiring'
                ? `No active customer packages are expiring within the next ${expiringDays} days.`
                : 'No customer package purchases match your filter criteria.'
            }
          />
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((p) => {
            const itemList = p.items || p.remainingItems || [];
            const statusKey = p.status || 'active';
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPurchaseId(p.id)}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 shadow-sm hover:border-primary-500/50 hover:shadow-md transition-all flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-[var(--text-primary)] truncate">
                        {p.customer?.fullName}
                      </h4>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {p.packageName} · {p.branch?.name}
                      </p>
                    </div>
                    <Badge variant={STATUS_VARIANTS[statusKey] || 'neutral'} size="small">
                      {p.isExpiringSoon && <AlertTriangle className="w-3 h-3" />}
                      {STATUS_LABELS[statusKey] || statusKey}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-xs border-y border-[var(--border-color)] py-2">
                    <span className="font-mono font-bold text-[var(--text-primary)]">
                      {formatCurrency(p.pricePaidAmount)}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Expires <strong className="text-[var(--text-primary)]">{p.expiryDate}</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {itemList.map((item) => (
                      <Badge
                        key={item.purchaseItemId || item.serviceId}
                        variant="neutral"
                        size="small"
                      >
                        {item.serviceName}:{' '}
                        <strong className="text-primary-500">
                          {item.quantityRemaining !== null
                            ? `${item.quantityRemaining}/${item.quantityIncluded}`
                            : `∞ (${item.quantityUsed})`}
                        </strong>
                      </Badge>
                    ))}
                  </div>
                </div>

                <div
                  className="pt-2 border-t border-[var(--border-color)] flex items-center justify-end"
                  onClick={(e) => e.stopPropagation()}
                >
                  <PackageActionMenu
                    ariaLabel={`Actions for ${p.customer?.fullName || 'purchase'}`}
                    items={buildPurchaseActionItems(p, itemList, statusKey)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST / TABLE VIEW */
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Package Snapshot</th>
                  <th className="py-3 px-4">Sold At</th>
                  <th className="py-3 px-4">Remaining Balance</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
                {rows.map((p) => {
                  const itemList = p.items || p.remainingItems || [];
                  const statusKey = p.status || 'active';
                  return (
                    <tr key={p.id} className="hover:bg-[var(--bg-app)] transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[var(--text-primary)]">
                          {p.customer?.fullName}
                        </p>
                        <div className="flex flex-wrap gap-2 text-[11px] text-[var(--text-muted)] mt-0.5">
                          {p.customer?.phoneNumber && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {p.customer.phoneNumber}
                            </span>
                          )}
                          {p.customer?.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {p.customer.email}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[var(--text-primary)]">{p.packageName}</p>
                        <p className="text-[11px] text-[var(--text-muted)] font-mono">
                          Paid {formatCurrency(p.pricePaidAmount)} · {p.purchaseDate}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">{p.branch?.name}</td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {itemList.map((item) => (
                            <Badge
                              key={item.purchaseItemId || item.serviceId}
                              variant="neutral"
                              size="small"
                            >
                              {item.serviceName}:{' '}
                              <strong className="text-primary-500">
                                {item.quantityRemaining !== null
                                  ? `${item.quantityRemaining}/${item.quantityIncluded}`
                                  : `∞ (${item.quantityUsed} used)`}
                              </strong>
                            </Badge>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[var(--text-primary)]">{p.expiryDate}</p>
                        {p.daysRemaining >= 0 && (
                          <p
                            className={`text-[11px] ${
                              p.daysRemaining <= 7
                                ? 'text-amber-500 font-bold'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {p.daysRemaining === 0
                              ? 'Expires today'
                              : `${p.daysRemaining} day(s) left`}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <Badge variant={STATUS_VARIANTS[statusKey] || 'neutral'} size="small">
                          {p.isExpiringSoon && <AlertTriangle className="w-3 h-3" />}
                          {STATUS_LABELS[statusKey] || statusKey}
                        </Badge>
                      </td>

                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <PackageActionMenu
                          ariaLabel={`Actions for ${p.customer?.fullName || 'purchase'}`}
                          items={buildPurchaseActionItems(p, itemList, statusKey)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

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

      <PurchaseDetailModal
        isOpen={Boolean(selectedPurchaseId)}
        purchaseId={selectedPurchaseId}
        onClose={() => setSelectedPurchaseId(null)}
        onOpenRedeem={(detail) => {
          setSelectedPurchaseId(null);
          setRedeemPurchase(detail);
        }}
      />

      <RedeemPackageModal
        isOpen={Boolean(redeemPurchase)}
        purchase={redeemPurchase}
        onClose={() => setRedeemPurchase(null)}
        onRedeemed={() => activeQuery.refetch()}
      />
    </div>
  );
}
