import { useState } from 'react';
import { Ban, Calendar, History, RotateCcw } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { Input } from '../../../components/shared/Input';
import { Spinner } from '../../../components/shared/Spinner';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { EmptyState } from '../../../components/shared/EmptyState';
import {
  useCancelPurchase,
  usePackagePurchaseDetail,
  useReverseRedemption,
} from '../hooks/useServicePackages';
import { servicePackagesApi } from '../api/servicePackagesApi';
import { usePermission } from '../../../hooks/usePermission';
import {
  formatCurrency,
  MAX_PACKAGE_PRICE,
  sanitizeDecimalInput,
  validateDecimalAmount,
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

export function PurchaseDetailModal({ purchaseId, isOpen, onClose, onOpenRedeem }) {
  const { can } = usePermission();
  const canRedeem = can('service_packages.redeem');
  const canReverse = can('service_packages.reverse_redemption');
  const canCancel = can('service_packages.cancel_purchase');

  const { data: detail, isLoading, error, refetch } = usePackagePurchaseDetail(
    isOpen ? purchaseId : null,
  );
  const reverseMutation = useReverseRedemption();
  const cancelMutation = useCancelPurchase();

  const [reversingLogId, setReversingLogId] = useState(null);
  const [reverseReason, setReverseReason] = useState('');
  const [showCancelPanel, setShowCancelPanel] = useState(false);
  const [settlementPreview, setSettlementPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundError, setRefundError] = useState('');
  const [cancelIdempotencyKey, setCancelIdempotencyKey] = useState('');

  if (!isOpen || !purchaseId) return null;

  const handleStartCancel = async () => {
    setShowCancelPanel(true);
    setRefundError('');
    setCancelIdempotencyKey(`ui-cancel-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
    setLoadingPreview(true);
    try {
      const preview = await servicePackagesApi.getCancellationPreview(purchaseId);
      setSettlementPreview(preview);
      setRefundAmount(String(preview?.maxRefundableAmount ?? 0));
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmReverse = async (e) => {
    e.preventDefault();
    if (!reversingLogId || reverseReason.trim().length < 3) return;
    await reverseMutation.mutateAsync({
      purchaseId,
      usageLogId: reversingLogId,
      reason: reverseReason.trim(),
    });
    setReversingLogId(null);
    setReverseReason('');
    refetch();
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (cancelReason.trim().length < 3) return;
    const maxRefund = settlementPreview?.maxRefundableAmount ?? MAX_PACKAGE_PRICE;
    if (refundAmount !== '') {
      const err = validateDecimalAmount(refundAmount, {
        required: false,
        min: 0,
        max: maxRefund,
        label: 'Refund amount',
      });
      if (err) {
        setRefundError(err);
        return;
      }
    }
    await cancelMutation.mutateAsync({
      purchaseId,
      payload: {
        reason: cancelReason.trim(),
        idempotencyKey:
          cancelIdempotencyKey ||
          `ui-cancel-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        ...(refundAmount !== '' ? { refundAmount: Number(refundAmount) } : {}),
      },
    });
    setShowCancelPanel(false);
    setCancelReason('');
    setRefundError('');
    refetch();
  };

  const footer = (
    <div className="flex items-center justify-between w-full">
      <div>
        {detail && canCancel && detail.status !== 'cancelled' && !showCancelPanel && (
          <Button
            type="button"
            variant="danger"
            size="small"
            icon={Ban}
            onClick={handleStartCancel}
          >
            Cancel & Settlement Preview
          </Button>
        )}
      </div>
      <Button type="button" variant="secondary" onClick={onClose}>
        Close
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={detail?.packageName || 'Package Purchase Ledger'}
      size="large"
      footer={footer}
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-12 gap-2 text-xs text-[var(--text-muted)]">
          <Spinner size="small" />
          <span>Loading immutable purchase ledger...</span>
        </div>
      ) : error ? (
        <ErrorMessage
          message={
            error?.response?.data?.error?.message ||
            error?.response?.data?.message ||
            'Unable to load purchase details'
          }
          onRetry={refetch}
        />
      ) : (
        <div className="space-y-6">
          {/* Header Meta & Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
            <div className="text-xs text-[var(--text-muted)]">
              Customer:{' '}
              <strong className="text-[var(--text-primary)]">{detail.customer?.fullName}</strong> · Sold
              at <strong className="text-[var(--text-primary)]">{detail.branch?.name}</strong> on{' '}
              {detail.purchaseDate}
            </div>
            <Badge variant={STATUS_VARIANTS[detail.status] || 'neutral'} size="small">
              {STATUS_LABELS[detail.status] || detail.status}
            </Badge>
          </div>

          {/* Settlement Stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Price Paid</p>
              <p className="mt-1 text-base font-bold text-[var(--text-primary)]">
                {formatCurrency(detail.pricePaidAmount)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Catalog Snapshot</p>
              <p className="mt-1 text-base font-bold text-[var(--text-primary)]">
                {formatCurrency(detail.catalogPriceSnapshot)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Consumed Value</p>
              <p className="mt-1 text-base font-bold text-primary-500">
                {formatCurrency(detail.settlement?.consumedValueAmount)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Expires</p>
              <p className="mt-1 text-sm font-bold text-[var(--text-primary)] flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-primary-500" />
                {detail.expiryDate}
              </p>
            </div>
          </div>

          {/* Service Credits Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Frozen Purchase Credits
              </h4>
              {canRedeem && detail.status === 'active' && onOpenRedeem && (
                <Button
                  type="button"
                  variant="primary"
                  size="small"
                  onClick={() => onOpenRedeem(detail)}
                >
                  Redeem Session
                </Button>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-[var(--border-color)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-app)] border-b border-[var(--border-color)] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                    <th className="px-4 py-2.5">Service</th>
                    <th className="px-4 py-2.5 text-right">Snapshot Price</th>
                    <th className="px-4 py-2.5 text-right">Included</th>
                    <th className="px-4 py-2.5 text-right">Used</th>
                    <th className="px-4 py-2.5 text-right">Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
                  {(detail.items || []).map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">
                        {item.serviceName}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {formatCurrency(item.servicePriceSnapshot)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {item.quantityIncluded ?? 'Unlimited'}
                      </td>
                      <td className="px-4 py-2.5 text-right">{item.quantityUsed}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-primary-500">
                        {item.quantityRemaining ?? 'Unlimited'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cancel Panel */}
          {showCancelPanel && (
            <form
              onSubmit={handleConfirmCancel}
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-rose-500">
                  Cancel Package Purchase & Settlement Preview
                </h4>
                <Button
                  type="button"
                  variant="ghost"
                  size="small"
                  onClick={() => setShowCancelPanel(false)}
                >
                  Dismiss
                </Button>
              </div>
              {loadingPreview ? (
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Spinner size="small" /> Calculating settlement cap...
                </div>
              ) : (
                settlementPreview && (
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-card)] p-3 text-xs border border-[var(--border-color)]">
                    <div>
                      <span className="text-[var(--text-muted)]">Paid:</span>{' '}
                      <strong>{formatCurrency(settlementPreview.paidAmount)}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Consumed:</span>{' '}
                      <strong>{formatCurrency(settlementPreview.consumedValueAmount)}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Max Refundable:</span>{' '}
                      <strong className="text-emerald-500">
                        {formatCurrency(settlementPreview.maxRefundableAmount)}
                      </strong>
                    </div>
                  </div>
                )
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Cancellation Reason"
                  required
                  minLength={3}
                  maxLength={255}
                  showCharCount
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Mandatory cancellation reason..."
                />
                <Input
                  label="Approved Refund Amount (₹)"
                  type="text"
                  inputMode="decimal"
                  maxLength={11}
                  showCharCount
                  value={refundAmount}
                  onChange={(e) => {
                    const val = sanitizeDecimalInput(e.target.value);
                    setRefundAmount(val);
                    const maxRefund = settlementPreview?.maxRefundableAmount ?? MAX_PACKAGE_PRICE;
                    setRefundError(
                      val
                        ? validateDecimalAmount(val, {
                            required: false,
                            min: 0,
                            max: maxRefund,
                            label: 'Refund amount',
                          })
                        : '',
                    );
                  }}
                  error={refundError}
                  placeholder="Approved refund amount"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="danger"
                  size="small"
                  loading={cancelMutation.isPending}
                >
                  Confirm Cancellation
                </Button>
              </div>
            </form>
          )}

          {/* Usage Ledger */}
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <History className="h-3.5 w-3.5" />
              Redemption & Reversal Ledger
            </h4>

            {(detail.usageLogs || []).length === 0 ? (
              <EmptyState
                title="No redemptions yet"
                description="Redemptions recorded at reception or appointments appear here."
                className="p-6"
              />
            ) : (
              <div className="space-y-2">
                {detail.usageLogs.map((log, idx) => {
                  const canReverseThis =
                    canReverse &&
                    !log.isReversed &&
                    detail.status !== 'cancelled' &&
                    idx === detail.usageLogs.findIndex((x) => !x.isReversed);

                  return (
                    <div
                      key={log.id}
                      className={`rounded-xl border border-[var(--border-color)] p-3 text-xs ${
                        log.isReversed ? 'bg-[var(--bg-app)] opacity-75' : 'bg-[var(--bg-card)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-[var(--text-primary)]">
                            {log.serviceName} × {log.quantityUsed}
                          </span>{' '}
                          <span className="text-[var(--text-muted)]">
                            at {log.branch?.name} · {new Date(log.usedAt).toLocaleString()}
                          </span>
                          {log.staffName && (
                            <span className="ml-2 text-[var(--text-muted)]">by {log.staffName}</span>
                          )}
                        </div>

                        {log.isReversed ? (
                          <Badge variant="warning" size="small">
                            Reversed: {log.reversalReason}
                          </Badge>
                        ) : (
                          canReverseThis && (
                            <Button
                              type="button"
                              variant="warning"
                              size="small"
                              icon={RotateCcw}
                              onClick={() => {
                                setReversingLogId(log.id);
                                setReverseReason('');
                              }}
                            >
                              Reverse
                            </Button>
                          )
                        )}
                      </div>

                      {reversingLogId === log.id && (
                        <form
                          onSubmit={handleConfirmReverse}
                          className="mt-2.5 flex items-end gap-2 border-t border-[var(--border-color)] pt-2.5"
                        >
                          <Input
                            label="Reversal Reason"
                            required
                            minLength={3}
                            maxLength={255}
                            showCharCount
                            value={reverseReason}
                            onChange={(e) => setReverseReason(e.target.value)}
                            placeholder="Reason for reversing redemption..."
                          />
                          <Button
                            type="submit"
                            variant="warning"
                            size="small"
                            loading={reverseMutation.isPending}
                          >
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="small"
                            onClick={() => setReversingLogId(null)}
                          >
                            Cancel
                          </Button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
