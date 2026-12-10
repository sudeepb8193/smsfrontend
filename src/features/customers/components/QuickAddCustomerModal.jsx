import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  UserPlus,
} from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import CustomSelector from '../../../components/shared/CustomSelector';
import Toggle from '../../../components/shared/Toggle';
import { useCustomerMutations, useDuplicateCheck } from '../hooks/useCustomers';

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

export default function QuickAddCustomerModal({
  isOpen,
  onClose,
  branches = [],
  defaultBranchId = '',
  orgId,
  onCreated,
}) {
  const [form, setForm] = useState({
    fullName: '',
    phoneCountryCode: '+1',
    phoneNumber: '',
    email: '',
    registeredBranchId: '',
    marketingOptIn: false,
    confirmFuzzyDuplicate: false,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [debouncedLookup, setDebouncedLookup] = useState({
    email: '',
    phoneNumber: '',
    phoneCountryCode: '+1',
  });

  const effectiveBranchId = defaultBranchId || form.registeredBranchId || '';

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedLookup({
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        phoneCountryCode: form.phoneCountryCode.trim() || '+1',
      });
    }, 350);
    return () => clearTimeout(t);
  }, [form.email, form.phoneNumber, form.phoneCountryCode]);

  const dupQuery = useDuplicateCheck(
    {
      ...debouncedLookup,
      registeredBranchId: effectiveBranchId || undefined,
    },
    orgId,
    { enabled: isOpen },
  );

  const { quickAdd } = useCustomerMutations(orgId);

  const resetAndClose = () => {
    setForm({
      fullName: '',
      phoneCountryCode: '+1',
      phoneNumber: '',
      email: '',
      registeredBranchId: '',
      marketingOptIn: false,
      confirmFuzzyDuplicate: false,
    });
    setErrors({});
    setServerError('');
    onClose?.();
  };

  const exactMatches = dupQuery.data?.exactMatches || [];
  const fuzzyWarnings = dupQuery.data?.fuzzyPhoneWarnings || [];

  const activeBranchObj = branches.find((b) => b.id === effectiveBranchId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};

    const cleanName = form.fullName.trim();
    const cleanPhone = form.phoneNumber.trim();
    const cleanEmail = form.email.trim();

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters';
    }

    if (!cleanPhone && !cleanEmail) {
      nextErrors.phoneNumber = 'Provide a phone number or email address';
      nextErrors.email = 'Provide a phone number or email address';
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (cleanPhone && !/^[+\d\s\-()]{6,20}$/.test(cleanPhone)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number';
    }

    if (exactMatches.length > 0) {
      setServerError(
        'An exact matching customer already exists in this organization.',
      );
      return;
    }

    if (fuzzyWarnings.length > 0 && !form.confirmFuzzyDuplicate) {
      nextErrors.confirmFuzzyDuplicate =
        'Confirm that this is a distinct customer to proceed';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      const created = await quickAdd.mutateAsync({
        fullName: cleanName,
        phoneCountryCode: form.phoneCountryCode.trim() || '+1',
        phoneNumber: cleanPhone || undefined,
        email: cleanEmail || undefined,
        registeredBranchId: effectiveBranchId || undefined,
        marketingOptIn: Boolean(form.marketingOptIn),
        confirmFuzzyDuplicate: Boolean(form.confirmFuzzyDuplicate),
      });
      onCreated?.(created);
      resetAndClose();
    } catch (err) {
      setServerError(extractErrMessage(err, 'Failed to register customer'));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetAndClose}
      title="Quick-Add Walk-In Customer"
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            variant="ghost"
            onClick={resetAndClose}
            disabled={quickAdd.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="quick-add-customer-form"
            variant="primary"
            icon={UserPlus}
            loading={quickAdd.isPending}
          >
            Register Customer
          </Button>
        </div>
      }
    >
      <form
        id="quick-add-customer-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {serverError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
          >
            {serverError}
          </div>
        )}

        <Input
          label="Full Name"
          name="fullName"
          required
          maxLength={150}
          showCharCount
          placeholder="e.g. Ananya Sharma"
          value={form.fullName}
          error={errors.fullName}
          onChange={(e) => {
            setForm((p) => ({ ...p, fullName: e.target.value }));
            setErrors((p) => ({ ...p, fullName: undefined }));
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Country Code"
            name="phoneCountryCode"
            maxLength={8}
            showCharCount
            placeholder="+1"
            value={form.phoneCountryCode}
            onChange={(e) =>
              setForm((p) => ({ ...p, phoneCountryCode: e.target.value }))
            }
          />
          <div className="sm:col-span-2">
            <Input
              label="Phone Number"
              name="phoneNumber"
              maxLength={20}
              showCharCount
              placeholder="e.g. 9876543210"
              value={form.phoneNumber}
              error={errors.phoneNumber}
              onChange={(e) => {
                setForm((p) => ({
                  ...p,
                  phoneNumber: e.target.value,
                  confirmFuzzyDuplicate: false,
                }));
                setErrors((p) => ({
                  ...p,
                  phoneNumber: undefined,
                  email: undefined,
                }));
              }}
            />
          </div>
        </div>

        <Input
          label="Email Address"
          name="email"
          type="email"
          maxLength={150}
          showCharCount
          placeholder="client@example.com"
          value={form.email}
          error={errors.email}
          onChange={(e) => {
            setForm((p) => ({ ...p, email: e.target.value }));
            setErrors((p) => ({
              ...p,
              email: undefined,
              phoneNumber: undefined,
            }));
          }}
          helperText="Provide at least a phone number or email address."
        />

        {defaultBranchId && activeBranchObj ? (
          <div>
            <label className="text-xs font-semibold text-[var(--text-primary)] block mb-1.5">
              Registered Branch (Topbar Active)
            </label>
            <div className="flex items-center gap-2 h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)]">
              <Building2 size={14} className="text-primary-500 shrink-0" />
              <span className="truncate">{activeBranchObj.name}</span>
            </div>
          </div>
        ) : (
          branches.length > 0 && (
            <CustomSelector
              label="Registered Branch (Optional)"
              value={form.registeredBranchId}
              onChange={(val) =>
                setForm((p) => ({ ...p, registeredBranchId: val || '' }))
              }
              placeholder="Organization-wide (No specific branch)"
              options={[
                { value: '', label: 'Organization-wide (No specific branch)' },
                ...branches.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          )
        )}

        <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
          <Toggle
            id="quickAddMarketingOptIn"
            name="marketingOptIn"
            size="sm"
            checked={form.marketingOptIn}
            onChange={(checked) =>
              setForm((p) => ({ ...p, marketingOptIn: checked }))
            }
            label="Marketing & Promotional Opt-In"
            description="Customer explicitly opted in to receive promotional offers and campaigns."
          />
        </div>

        {exactMatches.length > 0 && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
            <div className="flex items-center gap-2 text-rose-500 font-semibold text-xs">
              <AlertTriangle size={15} />
              <span>Exact duplicate customer already exists</span>
            </div>
            {exactMatches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between text-xs bg-[var(--bg-surface)] px-3 py-2 rounded-lg border border-[var(--border-color)]"
              >
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {m.fullName}
                  </span>{' '}
                  <span className="text-[var(--text-muted)]">
                    ({m.customerCode})
                  </span>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {m.email || m.phoneNormalized || m.phoneNumber}
                  </div>
                </div>
                <Link
                  to={`/customers/${m.id}`}
                  onClick={resetAndClose}
                  className="inline-flex items-center gap-1 text-primary-500 font-semibold hover:underline"
                >
                  Open Profile <ExternalLink size={12} />
                </Link>
              </div>
            ))}
          </div>
        )}

        {exactMatches.length === 0 && fuzzyWarnings.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
            <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs">
              <AlertTriangle size={15} />
              <span>Possible duplicate phone match detected</span>
            </div>
            {fuzzyWarnings.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between text-xs bg-[var(--bg-surface)] px-3 py-2 rounded-lg border border-[var(--border-color)]"
              >
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {m.fullName}
                  </span>{' '}
                  <span className="text-[var(--text-muted)]">
                    ({m.customerCode})
                  </span>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {m.phoneNormalized || m.phoneNumber}
                  </div>
                </div>
                <Link
                  to={`/customers/${m.id}`}
                  onClick={resetAndClose}
                  className="inline-flex items-center gap-1 text-primary-500 font-semibold hover:underline"
                >
                  View <ExternalLink size={12} />
                </Link>
              </div>
            ))}
            <div className="pt-1 space-y-1">
              <Toggle
                size="sm"
                checked={form.confirmFuzzyDuplicate}
                onChange={(checked) => {
                  setForm((p) => ({ ...p, confirmFuzzyDuplicate: checked }));
                  setErrors((p) => ({
                    ...p,
                    confirmFuzzyDuplicate: undefined,
                  }));
                }}
                label="Confirm separate customer"
                description="Create profile anyway after reviewing possible phone match."
              />
              {errors.confirmFuzzyDuplicate && (
                <p role="alert" className="text-xs text-rose-500 font-medium">
                  {errors.confirmFuzzyDuplicate}
                </p>
              )}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
