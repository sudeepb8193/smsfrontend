import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  ExternalLink,
  Layers,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from '../../../components/shared/Toast';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { Card } from '../../../components/shared/Card';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { Toggle } from '../../../components/shared/Toggle';
import { Skeleton } from '../../../components/shared/Skeleton';
import { EmptyState } from '../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { CharCount } from '../../../components/shared/CharCount';
import { usePermission } from '../../../hooks/usePermission';
import { servicePackagesApi } from '../api/servicePackagesApi';
import {
  usePackagePurchases,
  useReplaceComposition,
  useServicePackageDetail,
  useUpdatePackageBranchAvailability,
} from '../hooks/useServicePackages';
import { PackageSavingsBadge } from '../components/PackageSavingsBadge';
import { PackageEditModal } from '../components/PackageEditModal';
import { SellPackageModal } from '../components/SellPackageModal';
import { PurchaseDetailModal } from '../components/PurchaseDetailModal';
import { RedeemPackageModal } from '../components/RedeemPackageModal';
import {
  formatCurrency,
  formatDurationMinutes,
  MAX_SESSION_QUANTITY,
  sanitizeIntegerInput,
  validatePositiveInt,
} from '../utils/packageValidation';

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

export default function PackageDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can, isOwner } = usePermission();

  const canEdit = can('service_packages.edit');
  const canBranchAvail = can('service_packages.branch_availability');
  const canSell = can('service_packages.sell');
  const canViewPurchases = can('service_packages.purchase_history');

  const [activeTab, setActiveTab] = useState('overview');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSellModal, setShowSellModal] = useState(false);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState(null);
  const [redeemPurchase, setRedeemPurchase] = useState(null);

  const [editingComposition, setEditingComposition] = useState(false);
  const [draftItems, setDraftItems] = useState([]);
  const [catalogServices, setCatalogServices] = useState([]);
  const [serviceToAdd, setServiceToAdd] = useState('');

  const [draftEverywhereOverride, setDraftEverywhereOverride] = useState(null);
  const [draftBranchesOverride, setDraftBranchesOverride] = useState(null);

  const { data: pkg, isLoading, isError, error, refetch } = useServicePackageDetail(id);
  const {
    data: purchasesData,
    isLoading: loadingPurchases,
    refetch: refetchPurchases,
  } = usePackagePurchases(
    { packageId: id, limit: 20 },
    { enabled: Boolean(id) && canViewPurchases },
  );

  const replaceCompositionMutation = useReplaceComposition(id);
  const updateBranchMutation = useUpdatePackageBranchAvailability(id);

  useEffect(() => {
    if (!editingComposition) return;
    servicePackagesApi
      .lookupServices({ status: 'active', limit: 100 })
      .then((list) => setCatalogServices(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, [editingComposition]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !pkg) {
    return (
      <div className="space-y-4">
        <ErrorMessage
          message={
            error?.response?.data?.error?.message ||
            error?.response?.data?.message ||
            'Service package could not be retrieved or has been removed.'
          }
          onRetry={refetch}
        />
        <Button type="button" variant="secondary" onClick={() => navigate('/service-packages')}>
          Back to Service Packages
        </Button>
      </div>
    );
  }

  const purchases = purchasesData?.items || purchasesData?.data || [];
  const draftEverywhere =
    draftEverywhereOverride !== null ? draftEverywhereOverride : Boolean(pkg.availableEverywhere);
  const draftBranches =
    draftBranchesOverride ??
    (pkg.branchAvailability || []).map((b) => ({
      branchId: b.branchId,
      branchName: b.branchName,
      isAvailable: b.isAvailable,
    }));

  const tabs = [
    { id: 'overview', label: 'Included Services', icon: Layers, count: pkg.items?.length ?? 0 },
    { id: 'branches', label: 'Branch Availability', icon: Building2, count: pkg.branchAvailability?.length ?? 0 },
    ...(canViewPurchases
      ? [{ id: 'purchases', label: 'Customer Purchases', icon: Users, count: purchases.length }]
      : []),
  ];

  const handleStartEditComposition = () => {
    setDraftItems(
      (pkg.items || []).map((i) => ({
        serviceId: i.serviceId,
        serviceName: i.service?.name,
        basePriceAmount: i.service?.basePriceAmount,
        quantityIncluded: i.quantityIncluded,
      })),
    );
    setEditingComposition(true);
  };

  const handleSaveComposition = async () => {
    if (draftItems.length === 0) return;
    if (pkg.usageLimitType === 'fixed_count') {
      for (const item of draftItems) {
        const err = validatePositiveInt(item.quantityIncluded, {
          required: true,
          min: 1,
          max: MAX_SESSION_QUANTITY,
          label: `${item.serviceName || 'Service'} session count`,
        });
        if (err) {
          toast.error(err);
          return;
        }
      }
    }
    await replaceCompositionMutation.mutateAsync(
      draftItems.map((i) => ({
        serviceId: i.serviceId,
        quantityIncluded:
          pkg.usageLimitType === 'fixed_count' ? Number(i.quantityIncluded) : null,
      })),
    );
    setEditingComposition(false);
    refetch();
  };

  const handleSaveBranchAvailability = async () => {
    await updateBranchMutation.mutateAsync({
      ...(isOwner ? { availableEverywhere: draftEverywhere } : {}),
      ...(!draftEverywhere || !isOwner
        ? {
            branches: draftBranches.map((b) => ({
              branchId: b.branchId,
              isAvailable: b.isAvailable,
            })),
          }
        : {}),
    });
    setDraftEverywhereOverride(null);
    setDraftBranchesOverride(null);
    refetch();
  };

  const availableAddServiceOptions = catalogServices
    .filter((s) => !draftItems.some((d) => d.serviceId === s.id))
    .map((s) => ({
      value: s.id,
      label: `${s.name} (${formatCurrency(s.basePriceAmount)})`,
    }));

  return (
    <div className="space-y-6 pb-12">
      {/* Top Hero Header Card */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <button
            type="button"
            onClick={() => navigate('/service-packages')}
            className="hover:text-primary-500 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Service Packages
          </button>
          <span>/</span>
          <span className="text-[var(--text-primary)] font-bold truncate">{pkg.name}</span>
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden shrink-0 flex items-center justify-center">
              {pkg.imageUrl ? (
                <img src={pkg.imageUrl} alt={pkg.name} className="w-full h-full object-cover" />
              ) : (
                <Package className="w-6 h-6 text-primary-500" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[var(--text-primary)]">{pkg.name}</h1>
                <Badge
                  variant={pkg.status === 'active' ? 'success' : 'warning'}
                  size="small"
                >
                  {pkg.status}
                </Badge>
                <PackageSavingsBadge metrics={pkg.metrics} size="small" />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] mt-1">
                <span className="font-mono font-bold text-[var(--text-primary)]">
                  {formatCurrency(pkg.packagePriceAmount)}
                </span>
                {pkg.metrics?.catalogValueAmount > pkg.packagePriceAmount && (
                  <span className="line-through">
                    {formatCurrency(pkg.metrics.catalogValueAmount)}
                  </span>
                )}
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-primary-500" />
                  {pkg.usageLimitType === 'unlimited_within_validity'
                    ? 'Unlimited within validity'
                    : `${pkg.metrics?.totalSessionsIncluded ?? 0} Fixed Sessions`}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-primary-500" />
                  {pkg.validityType === 'fixed_date'
                    ? `Until ${pkg.fixedExpiryDate}`
                    : `${pkg.validityDays}d validity`}
                </span>
                <span>•</span>
                <span>{pkg.purchaseSummary?.active ?? 0} Active Sales</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canSell && pkg.status === 'active' && (
              <Button
                type="button"
                variant="primary"
                icon={ShoppingBag}
                onClick={() => setShowSellModal(true)}
              >
                Sell Package
              </Button>
            )}
            {canEdit && (
              <Button
                type="button"
                variant="secondary"
                icon={Pencil}
                onClick={() => setShowEditModal(true)}
              >
                Edit Package
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Mismatch Warning Alert Banner */}
      {(pkg.mismatchWarnings || []).length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5 text-xs text-amber-600 dark:text-amber-300">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            Service Availability Mismatch Detected Across {pkg.mismatchWarnings.length} Branch(es)
          </div>
          {pkg.mismatchWarnings.map((warn) => (
            <div key={warn.branchId}>
              <strong>{warn.branchName}:</strong>{' '}
              {warn.missingServices
                .map((m) => `${m.serviceName} (${m.reason.replace(/_/g, ' ')})`)
                .join(', ')}
              . Enable missing services in{' '}
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="underline font-semibold inline-flex items-center gap-0.5 cursor-pointer"
              >
                Service Management <ExternalLink className="w-3 h-3" />
              </button>
              .
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <UnderlineTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} showBorder />

      {/* Tab 1: Composition */}
      {activeTab === 'overview' && (
        <Card
          title="Included Services & Catalog Value"
          subtitle="Changes apply to future sales only; existing customer purchases remain locked to their purchase snapshots."
          action={
            canEdit &&
            !editingComposition && (
              <Button
                type="button"
                variant="secondary"
                size="small"
                icon={Pencil}
                onClick={handleStartEditComposition}
              >
                Edit Composition
              </Button>
            )
          }
        >
          {!editingComposition ? (
            <div className="overflow-hidden rounded-xl border border-[var(--border-color)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-app)] border-b border-[var(--border-color)] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Duration</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-right">Included</th>
                    <th className="py-3 px-4 text-right">Catalog Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
                  {(pkg.items || []).map((item) => {
                    const unit = item.service?.basePriceAmount ?? 0;
                    const qty = pkg.usageLimitType === 'fixed_count' ? item.quantityIncluded : 1;
                    return (
                      <tr key={item.id}>
                        <td className="py-3 px-4 font-bold text-[var(--text-primary)]">
                          {item.service?.name}
                        </td>
                        <td className="py-3 px-4 text-primary-500 font-medium">
                          {item.service?.categoryName || 'Uncategorized'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {formatDurationMinutes(item.service?.baseDurationMinutes)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono">{formatCurrency(unit)}</td>
                        <td className="py-3 px-4 text-right font-bold text-[var(--text-primary)]">
                          {item.quantityIncluded ?? 'Unlimited'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-primary-500">
                          {formatCurrency(Number(unit) * Number(qty || 1))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <CustomSelector
                    label="Add Active Service"
                    options={availableAddServiceOptions}
                    value={serviceToAdd}
                    onChange={(val) => setServiceToAdd(val)}
                    placeholder="Select an active service..."
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  icon={Plus}
                  disabled={!serviceToAdd}
                  onClick={() => {
                    const svc = catalogServices.find((s) => s.id === serviceToAdd);
                    if (!svc) return;
                    setDraftItems((prev) => [
                      ...prev,
                      {
                        serviceId: svc.id,
                        serviceName: svc.name,
                        basePriceAmount: svc.basePriceAmount,
                        quantityIncluded: pkg.usageLimitType === 'fixed_count' ? 1 : null,
                      },
                    ]);
                    setServiceToAdd('');
                  }}
                >
                  Add
                </Button>
              </div>

              <div className="space-y-2">
                {draftItems.map((item) => (
                  <div
                    key={item.serviceId}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-4 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.serviceName}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {formatCurrency(item.basePriceAmount)} per session
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {pkg.usageLimitType === 'fixed_count' ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            aria-label={`${item.serviceName} session count`}
                            value={item.quantityIncluded ?? ''}
                            onChange={(e) => {
                              const val = sanitizeIntegerInput(e.target.value);
                              setDraftItems((prev) =>
                                prev.map((x) =>
                                  x.serviceId === item.serviceId
                                    ? { ...x, quantityIncluded: val }
                                    : x,
                                ),
                              );
                            }}
                            className={`w-20 rounded-xl border ${
                              validatePositiveInt(item.quantityIncluded, {
                                required: true,
                                min: 1,
                                max: MAX_SESSION_QUANTITY,
                                label: 'Session count',
                              })
                                ? 'border-rose-500'
                                : 'border-[var(--border-color)] focus:border-primary-500'
                            } bg-[var(--bg-input)] text-[var(--text-primary)] px-2.5 py-1.5 text-center text-xs font-bold outline-none`}
                          />
                          <CharCount current={String(item.quantityIncluded ?? '')} max={4} />
                        </div>
                      ) : (
                        <Badge variant="primary" size="small">
                          Unlimited
                        </Badge>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="small"
                        icon={Trash2}
                        className="text-rose-500 hover:bg-rose-500/10"
                        disabled={draftItems.length <= 1}
                        onClick={() =>
                          setDraftItems((prev) =>
                            prev.filter((x) => x.serviceId !== item.serviceId),
                          )
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="small"
                  onClick={() => setEditingComposition(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="small"
                  loading={replaceCompositionMutation.isPending}
                  onClick={handleSaveComposition}
                >
                  Save Composition
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Tab 2: Branch Availability */}
      {activeTab === 'branches' && (
        <Card
          title="Branch Availability Rules"
          subtitle="Branch Managers can configure their assigned branches; Owners control organization-wide visibility."
          action={
            isOwner &&
            canBranchAvail && (
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  All Active Branches
                </span>
                <Toggle
                  size="sm"
                  checked={draftEverywhere}
                  onChange={(val) => setDraftEverywhereOverride(val)}
                />
              </div>
            )
          }
          footer={
            canBranchAvail && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  size="small"
                  loading={updateBranchMutation.isPending}
                  onClick={handleSaveBranchAvailability}
                >
                  Save Branch Availability
                </Button>
              </div>
            )
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {draftBranches.map((b) => {
              const warning = (pkg.mismatchWarnings || []).find((w) => w.branchId === b.branchId);
              const enabled = draftEverywhere ? true : b.isAvailable;
              return (
                <div
                  key={b.branchId}
                  className={`rounded-xl border p-4 ${
                    warning && enabled
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-[var(--border-color)] bg-[var(--bg-app)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary-500" />
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        {b.branchName}
                      </span>
                    </div>
                    <Toggle
                      size="sm"
                      checked={enabled}
                      disabled={!canBranchAvail || (draftEverywhere && isOwner)}
                      onChange={(val) => {
                        const base = draftBranchesOverride ?? draftBranches;
                        setDraftBranchesOverride(
                          base.map((x) =>
                            x.branchId === b.branchId ? { ...x, isAvailable: val } : x,
                          ),
                        );
                      }}
                    />
                  </div>
                  {warning && enabled && (
                    <p className="mt-2 text-xs text-amber-600 dark:text-amber-300">
                      Missing services: {warning.missingServices.map((m) => m.serviceName).join(', ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Tab 3: Customer Purchases */}
      {activeTab === 'purchases' && canViewPurchases && (
        <Card
          title={`Customer Purchases (${purchases.length})`}
          action={
            <Button
              type="button"
              variant="secondary"
              size="small"
              onClick={() => navigate('/service-packages/purchases')}
            >
              Open Full Purchases Console
            </Button>
          }
        >
          {loadingPurchases ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : purchases.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No purchases yet"
              description="No customers have purchased this package yet."
              className="p-8"
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-app)] border-b border-[var(--border-color)] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Branch</th>
                    <th className="py-3 px-4">Purchased / Expires</th>
                    <th className="py-3 px-4 text-right">Paid</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
                  {purchases.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-bold text-[var(--text-primary)]">
                        {p.customer?.fullName}
                      </td>
                      <td className="py-3 px-4">{p.branch?.name}</td>
                      <td className="py-3 px-4">
                        {p.purchaseDate} → {p.expiryDate}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[var(--text-primary)]">
                        {formatCurrency(p.pricePaidAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={STATUS_VARIANTS[p.status] || 'neutral'} size="small">
                          {STATUS_LABELS[p.status] || p.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          type="button"
                          variant="secondary"
                          size="small"
                          onClick={() => setSelectedPurchaseId(p.id)}
                        >
                          Ledger & Redeem
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <PackageEditModal
        isOpen={showEditModal}
        packageId={pkg.id}
        onClose={() => setShowEditModal(false)}
        onUpdated={() => refetch()}
      />

      <SellPackageModal
        isOpen={showSellModal}
        pkg={pkg}
        onClose={() => setShowSellModal(false)}
        onSold={() => {
          refetch();
          refetchPurchases();
        }}
      />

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
        onRedeemed={() => {
          refetch();
          refetchPurchases();
        }}
      />
    </div>
  );
}
