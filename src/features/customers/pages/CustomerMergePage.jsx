import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  GitMerge,
  ShieldAlert,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import CustomSelector from '../../../components/shared/CustomSelector';
import { Input } from '../../../components/shared/Input';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import { useAuth } from '../../auth/hooks/useAuth';
import {
  useCustomerMergePreview,
  useCustomerMutations,
  useCustomersList,
} from '../hooks/useCustomers';

function extractErrMessage(err, fallback) {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

export default function CustomerMergePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const orgId = user?.organizationId;

  const [survivingId, setSurvivingId] = useState(
    searchParams.get('survivingId') || '',
  );
  const [mergedId, setMergedId] = useState(searchParams.get('mergedId') || '');
  const [reason, setReason] = useState('Duplicate walk-in and portal profile');
  const [reasonError, setReasonError] = useState('');
  const [mergeError, setMergeError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [choices, setChoices] = useState({
    fullName: 'surviving',
    email: 'surviving',
    phone: 'surviving',
    dateOfBirth: 'surviving',
    gender: 'surviving',
    registeredBranchId: 'surviving',
    allergyStrategy: 'combine',
    marketingConsentChoice: 'keep_surviving',
  });

  const directoryQuery = useCustomersList({ page: 1, limit: 100 }, orgId);
  const allCustomers = directoryQuery.data?.items || [];

  const previewQuery = useCustomerMergePreview(survivingId, mergedId, orgId);
  const preview = previewQuery.data;
  const { mergeCustomers } = useCustomerMutations(orgId);

  const handleSwap = () => {
    setSurvivingId(mergedId);
    setMergedId(survivingId);
    setMergeError('');
  };

  const openConfirm = () => {
    setMergeError('');
    if (!reason.trim()) {
      setReasonError('Audit reason is required before executing a merge');
      return;
    }
    setConfirmOpen(true);
  };

  const handleExecute = async () => {
    setMergeError('');
    try {
      const idempotencyKey = `merge:${survivingId}:${mergedId}:${Date.now()}`;
      const res = await mergeCustomers.mutateAsync({
        survivingCustomerId: survivingId,
        mergedCustomerId: mergedId,
        reason: reason.trim(),
        idempotencyKey,
        fieldChoices: choices,
      });
      setConfirmOpen(false);
      navigate(`/customers/${res?.survivingCustomerId || survivingId}`);
    } catch (err) {
      setConfirmOpen(false);
      setMergeError(extractErrMessage(err, 'Unable to merge profiles'));
    }
  };

  const options = allCustomers.map((c) => ({
    value: c.id,
    label: `${c.fullName} (${c.customerCode}) — ${c.email || c.phoneNumber || 'No contact'}`,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Merge Duplicate Customer Profiles"
        description="Safely consolidate duplicate records while preserving package balances, audit history, and marketing consent provenance."
        action={
          <Button
            variant="ghost"
            icon={ArrowLeft}
            onClick={() => navigate('/customers')}
          >
            Back to Directory
          </Button>
        }
      />

      {mergeError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
        >
          {mergeError}
        </div>
      )}

      <Card title="Select Profiles to Consolidate">
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-end">
          <div className="lg:col-span-5">
            <CustomSelector
              label="Surviving Profile (Kept Active)"
              value={survivingId}
              placeholder="Search and select surviving profile..."
              onChange={(val) => setSurvivingId(val || '')}
              options={options}
            />
          </div>
          <div className="lg:col-span-1 flex justify-center">
            <Button
              variant="outline"
              icon={ArrowLeftRight}
              onClick={handleSwap}
              title="Swap surviving and absorbed profiles"
              disabled={!survivingId && !mergedId}
            />
          </div>
          <div className="lg:col-span-5">
            <CustomSelector
              label="Absorbed Duplicate Profile (Soft-Deleted)"
              value={mergedId}
              placeholder="Search and select duplicate profile..."
              onChange={(val) => setMergedId(val || '')}
              options={options.filter((o) => o.value !== survivingId)}
            />
          </div>
        </div>
      </Card>

      {survivingId && mergedId && survivingId === mergedId && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-semibold"
        >
          Please choose two distinct customer profiles.
        </div>
      )}

      {preview && (
        <div className="space-y-6">
          {!preview.canMerge && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 space-y-2"
            >
              <div className="flex items-center gap-2 text-rose-500 font-bold text-sm">
                <ShieldAlert size={18} />
                <span>Merge Blocked — Policy & Security Guard</span>
              </div>
              {preview.blockingReasons.map((b) => (
                <p key={b.code} className="text-xs text-[var(--text-primary)]">
                  <strong>{b.code}:</strong> {b.message}
                </p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              {
                title: 'Surviving Profile',
                data: preview.surviving,
                variant: 'success',
              },
              {
                title: 'Absorbed Duplicate',
                data: preview.merged,
                variant: 'warning',
              },
            ].map((side) => (
              <Card key={side.title} title={side.title}>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[var(--text-primary)]">
                      {side.data.fullName}
                    </span>
                    <Badge variant={side.variant}>{side.data.customerCode}</Badge>
                  </div>
                  <p className="text-[var(--text-muted)]">
                    Email: {side.data.email || '—'}
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Phone:{' '}
                    {side.data.phoneNormalized || side.data.phoneNumber || '—'}
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Branch: {side.data.registeredBranch?.name || 'All Branches'}
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Portal Account:{' '}
                    {side.data.user
                      ? `${side.data.user.email} (Linked)`
                      : 'Unlinked'}
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Records: {side.data._count?.customerPackagePurchases || 0}{' '}
                    packages • {side.data._count?.customerNotes || 0} notes •{' '}
                    {side.data._count?.customerAddresses || 0} addresses
                  </p>
                  <p className="text-[var(--text-muted)]">
                    Marketing Opt-In:{' '}
                    <strong>
                      {side.data.customerPreferences?.marketingOptIn
                        ? 'Opted In'
                        : 'Opted Out'}
                    </strong>
                    {side.data.customerPreferences?.marketingOptInSource
                      ? ` (${side.data.customerPreferences.marketingOptInSource})`
                      : ''}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <Card title="Field & Consent Resolution">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: 'fullName', label: 'Full Name' },
                { key: 'email', label: 'Email Address' },
                { key: 'phone', label: 'Phone Number' },
                { key: 'registeredBranchId', label: 'Registered Branch' },
              ].map((field) => (
                <CustomSelector
                  key={field.key}
                  label={field.label}
                  isSearchable={false}
                  isClearable={false}
                  value={choices[field.key]}
                  onChange={(val) =>
                    setChoices((p) => ({
                      ...p,
                      [field.key]: val || 'surviving',
                    }))
                  }
                  options={[
                    { value: 'surviving', label: 'Keep Surviving Profile Value' },
                    { value: 'merged', label: 'Take Absorbed Duplicate Value' },
                  ]}
                />
              ))}

              <CustomSelector
                label="Allergy & Safety Notes Strategy"
                isSearchable={false}
                isClearable={false}
                value={choices.allergyStrategy}
                onChange={(val) =>
                  setChoices((p) => ({
                    ...p,
                    allergyStrategy: val || 'combine',
                  }))
                }
                options={[
                  { value: 'combine', label: 'Combine Both Allergy Notes (Safest)' },
                  { value: 'keep_surviving', label: 'Keep Surviving Only' },
                  { value: 'take_merged', label: 'Take Absorbed Only' },
                ]}
              />

              <CustomSelector
                label="Marketing Consent Provenance Choice"
                isSearchable={false}
                isClearable={false}
                value={choices.marketingConsentChoice}
                onChange={(val) =>
                  setChoices((p) => ({
                    ...p,
                    marketingConsentChoice: val || 'keep_surviving',
                  }))
                }
                options={[
                  {
                    value: 'keep_surviving',
                    label: 'Keep Surviving Consent & Provenance',
                  },
                  {
                    value: 'take_merged',
                    label: 'Take Absorbed Consent & Provenance',
                  },
                ]}
              />
            </div>

            <div className="mt-4">
              <Input
                label="Audit Reason"
                required
                maxLength={255}
                showCharCount
                value={reason}
                error={reasonError}
                onChange={(e) => {
                  setReason(e.target.value);
                  setReasonError('');
                }}
              />
            </div>

            <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                Merging permanently consolidates packages, addresses, notes, and
                tags into the surviving customer record. Automated undo is
                disabled to protect financial integrity.
              </span>
            </div>

            <div className="mt-5 flex justify-end">
              <Button
                variant="primary"
                icon={GitMerge}
                disabled={!preview.canMerge}
                loading={mergeCustomers.isPending}
                onClick={openConfirm}
              >
                Execute Atomic Merge
              </Button>
            </div>
          </Card>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleExecute}
        loading={mergeCustomers.isPending}
        title="Confirm Customer Profile Merge?"
        message="This will consolidate all records into the surviving profile and archive the duplicate record."
        confirmText="Confirm Merge"
        variant="warning"
      />
    </div>
  );
}
