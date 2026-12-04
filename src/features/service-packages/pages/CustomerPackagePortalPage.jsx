import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  History,
  KeyRound,
  Package,
  ShieldCheck,
} from 'lucide-react';
import { toast } from '../../../components/shared/Toast';
import { Card } from '../../../components/shared/Card';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Badge } from '../../../components/shared/Badge';
import { Skeleton } from '../../../components/shared/Skeleton';
import { EmptyState } from '../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { Spinner } from '../../../components/shared/Spinner';
import { servicePackagesApi } from '../api/servicePackagesApi';
import {
  useMyPortalPackages,
  useMyPortalPurchaseDetail,
} from '../hooks/useServicePackages';
import { formatCurrency, sanitizeIntegerInput } from '../utils/packageValidation';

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

export default function CustomerPackagePortalPage() {
  const { data, isLoading, isError, error, refetch } = useMyPortalPackages({ limit: 20 });

  const [identifierType, setIdentifierType] = useState('email');
  const [identifierValue, setIdentifierValue] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);

  const [selectedPurchaseId, setSelectedPurchaseId] = useState(null);
  const detailQuery = useMyPortalPurchaseDetail(selectedPurchaseId);

  const handleInitiateLink = async (e) => {
    e.preventDefault();
    if (!identifierValue.trim()) return;
    setLinkBusy(true);
    try {
      const res = await servicePackagesApi.initiateCustomerLink(
        identifierType === 'email'
          ? { email: identifierValue.trim() }
          : { phoneNumber: identifierValue.trim() },
      );
      setChallenge(res);
      toast.success(`Verification code sent (${res.maskedDestination})`);
    } catch (err) {
      toast.error(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Unable to start verification',
      );
    } finally {
      setLinkBusy(false);
    }
  };

  const handleVerifyLink = async (e) => {
    e.preventDefault();
    if (!challenge?.challengeId || !otpInput.trim()) return;
    setLinkBusy(true);
    try {
      await servicePackagesApi.verifyCustomerLink({
        challengeId: challenge.challengeId,
        otpOrToken: otpInput.trim(),
      });
      toast.success('Your salon profile has been securely verified and linked');
      setChallenge(null);
      setOtpInput('');
      refetch();
    } catch (err) {
      toast.error(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Verification failed',
      );
    } finally {
      setLinkBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-12 w-56 rounded-xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorMessage
          message={
            error?.response?.data?.error?.message ||
            error?.response?.data?.message ||
            'Unable to load your package portal.'
          }
          onRetry={refetch}
        />
      </div>
    );
  }

  const isLinked = data?.linked;
  const purchases = data?.items || data?.data || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">My Service Packages</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          View your remaining package credits, expiration dates, and redemption history.
        </p>
      </div>

      {!isLinked ? (
        <div className="max-w-lg mx-auto">
          <Card
            title="Link & Verify Your Salon Profile"
            subtitle="Verify ownership with a one-time code before viewing purchased salon packages."
          >
            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
              <ShieldCheck className="w-5 h-5 text-primary-500 shrink-0" />
              <span>Your account will only display purchases belonging to your verified profile.</span>
            </div>

            {!challenge ? (
              <form onSubmit={handleInitiateLink} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="small"
                    variant={identifierType === 'email' ? 'primary' : 'secondary'}
                    onClick={() => setIdentifierType('email')}
                  >
                    Verify via Email
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant={identifierType === 'phone' ? 'primary' : 'secondary'}
                    onClick={() => setIdentifierType('phone')}
                  >
                    Verify via Phone
                  </Button>
                </div>

                <Input
                  label={identifierType === 'email' ? 'Customer Email' : 'Customer Phone Number'}
                  type={identifierType === 'email' ? 'email' : 'text'}
                  inputMode={identifierType === 'email' ? 'email' : 'tel'}
                  maxLength={identifierType === 'email' ? 255 : 20}
                  showCharCount
                  required
                  value={identifierValue}
                  onChange={(e) => setIdentifierValue(e.target.value)}
                  placeholder={
                    identifierType === 'email'
                      ? 'Enter your salon customer email...'
                      : 'Enter your salon customer phone number...'
                  }
                />

                <Button type="submit" variant="primary" fullWidth loading={linkBusy}>
                  Send Verification Code
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyLink} className="space-y-4">
                <div className="rounded-xl border border-primary-500/30 bg-primary-500/10 p-3 text-xs text-[var(--text-primary)]">
                  Enter the 6-digit code sent to <strong>{challenge.maskedDestination}</strong>.
                  {challenge.devOtp && (
                    <span className="block mt-1 font-mono text-primary-500">
                      Test OTP: {challenge.devOtp}
                    </span>
                  )}
                </div>

                <Input
                  label="Verification Code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  minLength={6}
                  showCharCount
                  icon={KeyRound}
                  required
                  value={otpInput}
                  onChange={(e) => setOtpInput(sanitizeIntegerInput(e.target.value))}
                  placeholder="6-digit OTP code"
                />

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setChallenge(null)}
                  >
                    Back
                  </Button>
                  <Button type="submit" variant="primary" className="flex-1" loading={linkBusy}>
                    Verify & Link Profile
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
            Verified Profile: <strong>{data.customer?.fullName}</strong>
          </div>

          {purchases.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6">
              <EmptyState
                icon={Package}
                title="No purchased packages yet"
                description="Ask at any salon reception desk to enroll in a treatment package."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {purchases.map((p) => {
                const selected = selectedPurchaseId === p.id;
                return (
                  <Card
                    key={p.id}
                    className={selected ? 'border-primary-500 ring-2 ring-primary-500/20' : ''}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[var(--text-primary)]">
                          {p.packageName}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {p.branch?.name} · Paid {formatCurrency(p.pricePaidAmount)}
                        </p>
                      </div>
                      <Badge variant={STATUS_VARIANTS[p.status] || 'neutral'} size="small">
                        {STATUS_LABELS[p.status] || p.status}
                      </Badge>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <Calendar className="h-3.5 w-3.5 text-primary-500" />
                      <span>
                        Valid {p.purchaseDate} → {p.expiryDate}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[var(--border-color)] pt-3">
                      {(p.items || []).map((item) => (
                        <div key={item.id} className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {item.serviceName}
                          </span>
                          <span className="font-bold text-primary-500">
                            {item.quantityRemaining !== null
                              ? `${item.quantityRemaining} of ${item.quantityIncluded} left`
                              : `Unlimited (${item.quantityUsed} used)`}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex justify-end">
                      <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        icon={History}
                        onClick={() => setSelectedPurchaseId(selected ? null : p.id)}
                      >
                        {selected ? 'Hide Usage History' : 'View Usage History'}
                      </Button>
                    </div>

                    {selected && (
                      <div className="mt-3 border-t border-[var(--border-color)] pt-3 space-y-2">
                        {detailQuery.isLoading ? (
                          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <Spinner size="small" /> Loading history...
                          </div>
                        ) : (detailQuery.data?.usageLogs || []).length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)]">
                            No redemptions recorded yet.
                          </p>
                        ) : (
                          detailQuery.data.usageLogs.map((u) => (
                            <div
                              key={u.id}
                              className="flex items-center justify-between rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] px-3 py-2 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-[var(--text-primary)]">
                                  {u.serviceName} × {u.quantityUsed}
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {u.branch?.name} · {new Date(u.usedAt).toLocaleString()}
                                </p>
                              </div>
                              {u.isReversed && (
                                <Badge variant="warning" size="small">
                                  Reversed
                                </Badge>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
