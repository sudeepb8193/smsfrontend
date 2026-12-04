import { useState } from 'react';
import { Package, CheckSquare, Eye } from 'lucide-react';
import { Card } from '../../../components/shared/Card';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { Skeleton } from '../../../components/shared/Skeleton';
import { EmptyState } from '../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { useCustomerPackagePurchases } from '../hooks/useServicePackages';
import { formatCurrency } from '../utils/packageValidation';
import { RedeemPackageModal } from './RedeemPackageModal';
import { PurchaseDetailModal } from './PurchaseDetailModal';
import { usePermission } from '../../../hooks/usePermission';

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

/**
 * Reusable Module 15 integration component for Customer Profile drawers/tabs.
 */
export function CustomerPackagesSection({ customerId }) {
  const { can } = usePermission();
  const canViewPurchases = can('service_packages.purchase_history');
  const canRedeem = can('service_packages.redeem');

  const { data, isLoading, error, refetch } = useCustomerPackagePurchases(
    customerId,
    { limit: 20 },
    { enabled: Boolean(customerId) && canViewPurchases },
  );

  const [redeemPurchase, setRedeemPurchase] = useState(null);
  const [detailPurchaseId, setDetailPurchaseId] = useState(null);

  if (!canViewPurchases) return null;

  const purchases = data?.items || data?.data || [];

  return (
    <Card
      title="Customer Service Packages"
      subtitle="Active package balances, validity dates, and session redemptions"
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : error ? (
        <ErrorMessage
          message="Unable to load customer package balances."
          onRetry={refetch}
        />
      ) : purchases.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No packages purchased"
          description="No service packages have been purchased by this customer yet."
          className="p-6"
        />
      ) : (
        <div className="space-y-3">
          {purchases.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[var(--text-primary)]">
                      {p.packageName}
                    </span>
                    <Badge variant={STATUS_VARIANTS[p.status] || 'neutral'} size="small">
                      {STATUS_LABELS[p.status] || p.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Purchased {p.purchaseDate} · Expires {p.expiryDate} · Paid{' '}
                    {formatCurrency(p.pricePaidAmount)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    icon={Eye}
                    onClick={() => setDetailPurchaseId(p.id)}
                  >
                    Ledger
                  </Button>
                  {canRedeem && p.status === 'active' && (
                    <Button
                      type="button"
                      variant="primary"
                      size="small"
                      icon={CheckSquare}
                      onClick={() => setRedeemPurchase(p)}
                    >
                      Redeem
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(p.items || []).map((item) => (
                  <Badge
                    key={item.purchaseItemId || item.serviceId}
                    variant="neutral"
                    size="small"
                  >
                    {item.serviceName}:{' '}
                    <strong className="text-primary-500">
                      {item.quantityRemaining !== null
                        ? `${item.quantityRemaining}/${item.quantityIncluded} left`
                        : `Unlimited (${item.quantityUsed} used)`}
                    </strong>
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <RedeemPackageModal
        isOpen={Boolean(redeemPurchase)}
        purchase={redeemPurchase}
        onClose={() => setRedeemPurchase(null)}
        onRedeemed={() => refetch()}
      />

      <PurchaseDetailModal
        isOpen={Boolean(detailPurchaseId)}
        purchaseId={detailPurchaseId}
        onClose={() => setDetailPurchaseId(null)}
        onOpenRedeem={(purchaseDetail) => {
          setDetailPurchaseId(null);
          setRedeemPurchase(purchaseDetail);
        }}
      />
    </Card>
  );
}
