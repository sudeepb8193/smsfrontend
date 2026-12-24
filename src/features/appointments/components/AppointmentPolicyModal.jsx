import { useState } from 'react';
import { Settings } from 'lucide-react';
import Modal from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import CustomSelector from '../../../components/shared/CustomSelector';
import Input from '../../../components/shared/Input';
import Textarea from '../../../components/shared/Textarea';
import Toggle from '../../../components/shared/Toggle';
import Skeleton from '../../../components/shared/Skeleton';
import { useAppointmentMutations, useAppointmentPolicies } from '../hooks/useAppointments';

const POLICY_FIELD_RULES = {
  noShowRiskWindowDays: { label: 'Risk Window (Days)', min: 1, max: 365, decimal: false, required: true },
  noShowRiskThreshold: { label: 'Risk Threshold (No-Shows)', min: 1, max: 20, decimal: false, required: true },
  minBookingLeadMinutes: { label: 'Min Lead Time (Mins)', min: 0, max: 10080, decimal: false, required: true },
  maxBookingAdvanceDays: { label: 'Max Advance Window (Days)', min: 1, max: 365, decimal: false, required: true },
  noShowGracePeriodMinutes: { label: 'No-Show Grace Period (Mins)', min: 1, max: 1440, decimal: false, required: true },
  rescheduleCutoffMinutes: { label: 'Reschedule Cutoff (Mins)', min: 0, max: 10080, decimal: false, required: true },
  cancellationCutoffMinutes: { label: 'Cancellation Cutoff (Mins)', min: 0, max: 10080, decimal: false, required: true },
  cancellationFeeAmount: { label: 'Cancellation Fee', min: 0, max: 999999, decimal: true, required: false },
  noShowFeeAmount: { label: 'No-Show Fee', min: 0, max: 999999, decimal: true, required: false },
};

function validateNumericField(field, rawValue) {
  const rule = POLICY_FIELD_RULES[field];
  if (!rule) return '';

  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return rule.required ? `${rule.label} is required` : '';
  }

  const pattern = rule.decimal ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/;
  if (!pattern.test(trimmed)) {
    return rule.decimal
      ? 'Only valid numbers are allowed (max 2 decimals)'
      : 'Only whole numbers are allowed';
  }

  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < rule.min || num > rule.max) {
    return `Must be between ${rule.min} and ${rule.max}`;
  }

  return '';
}

function buildInitialPolicyForm(data) {
  return {
    appointmentConfirmationMode: data?.appointmentConfirmationMode || 'auto',
    noShowRiskWindowDays: String(data?.noShowRiskWindowDays ?? 90),
    noShowRiskThreshold: String(data?.noShowRiskThreshold ?? 2),
    onlineBookingEnabled: data?.branchPolicy?.onlineBookingEnabled ?? true,
    minBookingLeadMinutes: String(data?.branchPolicy?.minBookingLeadMinutes ?? 0),
    maxBookingAdvanceDays: String(data?.branchPolicy?.maxBookingAdvanceDays ?? 90),
    rescheduleCutoffMinutes: String(data?.branchPolicy?.rescheduleCutoffMinutes ?? 120),
    cancellationCutoffMinutes: String(data?.branchPolicy?.cancellationCutoffMinutes ?? 120),
    cancellationFeeAmount:
      data?.branchPolicy?.cancellationFeeAmount !== null &&
      data?.branchPolicy?.cancellationFeeAmount !== undefined
        ? String(data.branchPolicy.cancellationFeeAmount)
        : '',
    noShowGracePeriodMinutes: String(data?.branchPolicy?.noShowGracePeriodMinutes ?? 15),
    noShowFeeAmount:
      data?.branchPolicy?.noShowFeeAmount !== null &&
      data?.branchPolicy?.noShowFeeAmount !== undefined
        ? String(data.branchPolicy.noShowFeeAmount)
        : '',
    cancellationPolicyText: data?.branchPolicy?.cancellationPolicyText || '',
  };
}

function AppointmentPolicyForm({ initialData, branchId, orgId, isOpen, onClose }) {
  const { updatePolicies } = useAppointmentMutations(orgId);
  const [form, setForm] = useState(() => buildInitialPolicyForm(initialData));
  const [errors, setErrors] = useState({});

  const handleNumericChange = (field, rawValue) => {
    const rule = POLICY_FIELD_RULES[field];
    const typingPattern = rule?.decimal ? /^\d*(?:\.\d{0,2})?$/ : /^\d*$/;

    if (!typingPattern.test(rawValue)) {
      setErrors((prev) => ({
        ...prev,
        [field]: rule?.decimal
          ? 'Only numeric values allowed (e.g. 250 or 250.50)'
          : 'Only numbers (0-9) are allowed',
      }));
      return;
    }

    setForm((prev) => ({ ...prev, [field]: rawValue }));
    const errMsg = validateNumericField(field, rawValue);
    setErrors((prev) => ({ ...prev, [field]: errMsg }));
  };

  const handleSave = async () => {
    const fieldsToValidate = [
      'noShowRiskWindowDays',
      'noShowRiskThreshold',
      ...(branchId
        ? [
            'minBookingLeadMinutes',
            'maxBookingAdvanceDays',
            'noShowGracePeriodMinutes',
            'rescheduleCutoffMinutes',
            'cancellationCutoffMinutes',
            'cancellationFeeAmount',
            'noShowFeeAmount',
          ]
        : []),
    ];

    const nextErrors = {};
    for (const field of fieldsToValidate) {
      const err = validateNumericField(field, form[field]);
      if (err) nextErrors[field] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    await updatePolicies.mutateAsync({
      branchId: branchId || undefined,
      appointmentConfirmationMode: form.appointmentConfirmationMode,
      noShowRiskWindowDays: Number(form.noShowRiskWindowDays),
      noShowRiskThreshold: Number(form.noShowRiskThreshold),
      ...(branchId
        ? {
            onlineBookingEnabled: form.onlineBookingEnabled,
            minBookingLeadMinutes: Number(form.minBookingLeadMinutes),
            maxBookingAdvanceDays: Number(form.maxBookingAdvanceDays),
            rescheduleCutoffMinutes: Number(form.rescheduleCutoffMinutes),
            cancellationCutoffMinutes: Number(form.cancellationCutoffMinutes),
            cancellationFeeAmount:
              form.cancellationFeeAmount.trim() !== ''
                ? Number(form.cancellationFeeAmount)
                : null,
            noShowGracePeriodMinutes: Number(form.noShowGracePeriodMinutes),
            noShowFeeAmount:
              form.noShowFeeAmount.trim() !== '' ? Number(form.noShowFeeAmount) : null,
            cancellationPolicyText: form.cancellationPolicyText.trim() || null,
          }
        : {}),
    });
    onClose?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Appointment & Policy Configuration"
      size="large"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="ghost" onClick={onClose} disabled={updatePolicies.isPending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon={Settings}
            loading={updatePolicies.isPending}
            onClick={handleSave}
          >
            Save Policies
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Organization Confirmation & Risk Settings
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CustomSelector
              label="Confirmation Behavior"
              options={[
                { value: 'auto', label: 'Automatic on Booking' },
                { value: 'explicit_customer', label: 'Explicit Customer Confirmation' },
              ]}
              value={form.appointmentConfirmationMode}
              onChange={(val) =>
                setForm((p) => ({ ...p, appointmentConfirmationMode: val }))
              }
              isSearchable={false}
              isClearable={false}
            />
            <Input
              label="Risk Window (Days)"
              type="text"
              inputMode="numeric"
              required
              value={form.noShowRiskWindowDays}
              error={errors.noShowRiskWindowDays}
              onChange={(e) => handleNumericChange('noShowRiskWindowDays', e.target.value)}
            />
            <Input
              label="Risk Threshold (No-Shows)"
              type="text"
              inputMode="numeric"
              required
              value={form.noShowRiskThreshold}
              error={errors.noShowRiskThreshold}
              onChange={(e) => handleNumericChange('noShowRiskThreshold', e.target.value)}
            />
          </div>
        </div>

        {branchId ? (
          <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Branch Booking, Cutoff & Fee Policy
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Controls online portal availability, cutoffs, grace period, and policy fees.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold">Online Booking</span>
                <Toggle
                  size="sm"
                  checked={form.onlineBookingEnabled}
                  onChange={(v) => setForm((p) => ({ ...p, onlineBookingEnabled: v }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Min Lead Time (Mins)"
                type="text"
                inputMode="numeric"
                required
                value={form.minBookingLeadMinutes}
                error={errors.minBookingLeadMinutes}
                onChange={(e) => handleNumericChange('minBookingLeadMinutes', e.target.value)}
              />
              <Input
                label="Max Advance Window (Days)"
                type="text"
                inputMode="numeric"
                required
                value={form.maxBookingAdvanceDays}
                error={errors.maxBookingAdvanceDays}
                onChange={(e) => handleNumericChange('maxBookingAdvanceDays', e.target.value)}
              />
              <Input
                label="No-Show Grace Period (Mins)"
                type="text"
                inputMode="numeric"
                required
                value={form.noShowGracePeriodMinutes}
                error={errors.noShowGracePeriodMinutes}
                onChange={(e) => handleNumericChange('noShowGracePeriodMinutes', e.target.value)}
              />
              <Input
                label="Reschedule Cutoff (Mins)"
                type="text"
                inputMode="numeric"
                required
                value={form.rescheduleCutoffMinutes}
                error={errors.rescheduleCutoffMinutes}
                onChange={(e) => handleNumericChange('rescheduleCutoffMinutes', e.target.value)}
              />
              <Input
                label="Cancellation Cutoff (Mins)"
                type="text"
                inputMode="numeric"
                required
                value={form.cancellationCutoffMinutes}
                error={errors.cancellationCutoffMinutes}
                onChange={(e) => handleNumericChange('cancellationCutoffMinutes', e.target.value)}
              />
              <Input
                label="Cancellation Fee"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={form.cancellationFeeAmount}
                error={errors.cancellationFeeAmount}
                onChange={(e) => handleNumericChange('cancellationFeeAmount', e.target.value)}
              />
              <Input
                label="No-Show Fee"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={form.noShowFeeAmount}
                error={errors.noShowFeeAmount}
                onChange={(e) => handleNumericChange('noShowFeeAmount', e.target.value)}
              />
            </div>

            <Textarea
              label="Branch Cancellation Policy Text"
              rows={2}
              value={form.cancellationPolicyText}
              onChange={(e) =>
                setForm((p) => ({ ...p, cancellationPolicyText: e.target.value }))
              }
            />
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            Select a specific branch in the workspace to edit branch-level cutoffs and fees.
          </p>
        )}
      </div>
    </Modal>
  );
}

export default function AppointmentPolicyModal({
  isOpen,
  onClose,
  branchId,
  orgId,
}) {
  const { data, isLoading } = useAppointmentPolicies(
    branchId,
    orgId,
    Boolean(isOpen),
  );

  if (!isOpen) return null;

  if (isLoading || !data) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Appointment & Policy Configuration"
        size="large"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-12 rounded-xl" />
        </div>
      </Modal>
    );
  }

  return (
    <AppointmentPolicyForm
      key={`${branchId || 'org'}-${data.appointmentConfirmationMode}-${data.noShowRiskThreshold}-${data.branchPolicy?.noShowGracePeriodMinutes ?? 'none'}`}
      initialData={data}
      branchId={branchId}
      orgId={orgId}
      isOpen={isOpen}
      onClose={onClose}
    />
  );
}
