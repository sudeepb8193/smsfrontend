import { AlertTriangle, Calculator, CreditCard, RefreshCw, ShieldCheck, TrendingUp, UserCheck } from 'lucide-react';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import Skeleton from '../../../components/shared/Skeleton';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import { useCustomerMetrics, useCrmMutations } from '../hooks/useCustomers';

function formatMoney(amount, currencyCode = 'INR', decimals = 2) {
  const num = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode || 'INR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
  } catch {
    return `${currencyCode || 'INR'} ${num.toFixed(decimals)}`;
  }
}

export function CustomerLtvStrip({
  customerId,
  orgId,
  canViewMetrics = false,
  canReconcile = false,
}) {
  const metricsQuery = useCustomerMetrics(customerId, orgId, canViewMetrics);
  const { reconcileMetrics } = useCrmMutations(orgId);

  if (!canViewMetrics) return null;

  if (metricsQuery.isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (metricsQuery.isError) {
    return (
      <ErrorMessage
        title="Unable to load customer lifetime metrics"
        message={
          metricsQuery.error?.response?.data?.error?.message ||
          metricsQuery.error?.message ||
          'Metrics unavailable'
        }
        onRetry={() => metricsQuery.refetch()}
      />
    );
  }

  const m = metricsQuery.data;
  if (!m) return null;

  const decimals = m.currencyDecimalPlaces === 0 ? 0 : 2;
  const currency = m.currencyCode || 'INR';

  return (
    <div className="space-y-3">
      {!m.isVerified && (
        <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300 font-semibold">
            <AlertTriangle size={16} className="shrink-0" />
            <span>
              Unverified Refund Quarantine: {m.pendingQuarantineCount} cancelled package refund(s) require Owner resolution before LTV certification.
            </span>
          </div>
          <Badge variant="warning" size="small">
            UNVERIFIED_QUARANTINED_REFUND
          </Badge>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
            <span>Net Lifetime Spend</span>
            <TrendingUp size={14} className="text-primary-500" />
          </div>
          <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">
            {formatMoney(m.totalSpendAmount, currency, decimals)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Gross: {formatMoney(m.grossSpendAmount, currency, decimals)}
          </p>
        </Card>

        <Card className="p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
            <span>Total Refunded</span>
            <CreditCard size={14} className="text-amber-500" />
          </div>
          <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">
            {formatMoney(m.totalRefundedAmount, currency, decimals)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Settled tx: {m.settledFinancialTxCount ?? 0}
          </p>
        </Card>

        <Card className="p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
            <span>Average Ticket</span>
            <Calculator size={14} className="text-teal-500" />
          </div>
          <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">
            {formatMoney(m.averageTicketAmount, currency, decimals)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Active paid tx: {m.activePaidTxCount ?? 0}
          </p>
        </Card>

        <Card className="p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
            <span>Visits & Appointments</span>
            <UserCheck size={14} className="text-primary-500" />
          </div>
          <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">
            {m.totalVisits ?? 0}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {m.lastVisitDate
              ? `Last: ${String(m.lastVisitDate).slice(0, 10)}`
              : 'Awaiting completed visit'}
          </p>
        </Card>

        <Card className="p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
            <span>Ledger Integrity</span>
            <ShieldCheck
              size={14}
              className={m.isVerified ? 'text-emerald-500' : 'text-amber-500'}
            />
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <Badge variant={m.isVerified ? 'success' : 'warning'} size="small">
              {m.isVerified ? 'Verified' : 'Quarantined'}
            </Badge>
            {canReconcile && (
              <Button
                type="button"
                size="small"
                variant="outline"
                icon={RefreshCw}
                loading={reconcileMetrics.isPending}
                onClick={() => reconcileMetrics.mutate(customerId)}
              >
                Reconcile
              </Button>
            )}
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">
            {m.lastRecalculatedAt
              ? `Synced ${new Date(m.lastRecalculatedAt).toLocaleDateString()}`
              : 'Not yet recalculated'}
          </p>
        </Card>
      </div>
    </div>
  );
}
