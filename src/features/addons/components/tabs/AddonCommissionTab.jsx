import { useState } from 'react';
import { Calculator, Percent, ShieldAlert } from 'lucide-react';
import { Badge } from '../../../../components/shared/Badge';
import { Button } from '../../../../components/shared/Button';
import { Card } from '../../../../components/shared/Card';
import { CustomSelector } from '../../../../components/shared/CustomSelector';
import { DatePicker } from '../../../../components/shared/DatePicker';
import { ErrorMessage } from '../../../../components/shared/ErrorMessage';
import { Input } from '../../../../components/shared/Input';
import { Skeleton } from '../../../../components/shared/Skeleton';
import { Toggle } from '../../../../components/shared/Toggle';
import { toast } from '../../../../components/shared/Toast';
import { addonsApi } from '../../api/addonsApi';
import {
  useAddonCommission,
  useUpdateAddonCommission,
} from '../../hooks/useAddons';
import {
  formatCurrency,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  validateAddonCommission,
} from '../../utils/addonValidation';

function CommissionEditorForm({ addonId, data, canEdit }) {
  const updateMutation = useUpdateAddonCommission(addonId);

  const [isCommissionEligible, setIsCommissionEligible] = useState(() =>
    Boolean(data?.config?.isCommissionEligible ?? true),
  );
  const [commissionType, setCommissionType] = useState(
    () => data?.config?.commissionType || 'percentage',
  );
  const [commissionValue, setCommissionValue] = useState(() =>
    String(data?.config?.commissionValue ?? 0),
  );
  const [effectiveFrom, setEffectiveFrom] = useState(
    () =>
      data?.config?.effectiveFrom || new Date().toISOString().split('T')[0],
  );
  const [effectiveTo, setEffectiveTo] = useState(
    () => data?.config?.effectiveTo || '',
  );

  const [previewQty, setPreviewQty] = useState('1');
  const [previewResult, setPreviewResult] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  const commissionError = validateAddonCommission({
    isCommissionEligible,
    commissionType,
    commissionValue,
    effectiveFrom,
    effectiveTo,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    if (commissionError) {
      toast.error(commissionError);
      return;
    }

    await updateMutation.mutateAsync({
      isCommissionEligible,
      commissionType,
      commissionValue: isCommissionEligible ? Number(commissionValue) : 0,
      effectiveFrom,
      effectiveTo: effectiveTo || null,
    });
    setPreviewResult(null);
  };

  const handleEvaluatePreview = async () => {
    try {
      setEvaluating(true);
      const res = await addonsApi.evaluateCommission(addonId, {
        quantity: Math.max(1, Number(previewQty || 1)),
      });
      setPreviewResult(res);
    } catch (err) {
      toast.error(err?.message || 'Failed to evaluate commission');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
            <Toggle
              label="Commission Eligible"
              description="When disabled, zero commission is earned for selling or performing this add-on regardless of staff role"
              checked={isCommissionEligible}
              disabled={!canEdit}
              onChange={setIsCommissionEligible}
            />
          </div>

          {isCommissionEligible ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomSelector
                  label="Commission Type"
                  disabled={!canEdit}
                  isSearchable={false}
                  isClearable={false}
                  value={commissionType}
                  onChange={setCommissionType}
                  options={[
                    {
                      value: 'percentage',
                      label: 'Percentage (%) of Add-on Selling Price',
                    },
                    {
                      value: 'fixed',
                      label: 'Fixed Flat Amount (₹) per Unit Sold',
                    },
                  ]}
                />

                <Input
                  label={
                    commissionType === 'percentage'
                      ? 'Commission Rate (%)'
                      : 'Fixed Commission per Unit (₹)'
                  }
                  type="text"
                  inputMode="decimal"
                  disabled={!canEdit}
                  placeholder="0.00"
                  leftIcon={
                    <Percent className="w-4 h-4 text-[var(--text-muted)]" />
                  }
                  value={commissionValue}
                  onChange={(e) =>
                    setCommissionValue(sanitizeDecimalInput(e.target.value))
                  }
                  error={
                    commissionValue && commissionError && !effectiveTo
                      ? commissionError
                      : ''
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DatePicker
                  label="Effective From"
                  value={effectiveFrom}
                  disabled={!canEdit}
                  onChange={(val) => setEffectiveFrom(val)}
                  required
                  helperText="Start date in organization timezone"
                />

                <DatePicker
                  label="Effective To (Optional)"
                  value={effectiveTo}
                  disabled={!canEdit}
                  onChange={(val) => setEffectiveTo(val)}
                  helperText="Leave empty for ongoing commission"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Commission Ineligible:</strong> Payout is always ₹0.00
                  for this add-on.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DatePicker
                  label="Effective From"
                  value={effectiveFrom}
                  disabled={!canEdit}
                  onChange={(val) => setEffectiveFrom(val)}
                  required
                />
                <DatePicker
                  label="Effective To (Optional)"
                  value={effectiveTo}
                  disabled={!canEdit}
                  onChange={(val) => setEffectiveTo(val)}
                />
              </div>
            </div>
          )}

          {canEdit && (
            <div className="flex justify-end pt-3 border-t border-[var(--border-color)]">
              <Button
                type="submit"
                variant="primary"
                loading={updateMutation.isPending}
              >
                Save Commission Rules
              </Button>
            </div>
          )}
        </form>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary-500" />
              <span>
                Saved Commission Evaluation Preview (Module 37 Contract)
              </span>
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Tests the saved database configuration at the add-on&apos;s current
              price ({formatCurrency(data?.priceAmount)}).
            </p>
          </div>

          <div className="flex items-end gap-2">
            <div className="w-24">
              <Input
                label="Quantity"
                value={previewQty}
                onChange={(e) =>
                  setPreviewQty(sanitizeIntegerInput(e.target.value) || '1')
                }
              />
            </div>
            <Button
              variant="secondary"
              loading={evaluating}
              onClick={handleEvaluatePreview}
            >
              Simulate Payout
            </Button>
          </div>
        </div>

        {previewResult && (
          <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-[var(--text-muted)]">
                Eligible Sale Total
              </span>
              <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                {formatCurrency(previewResult.eligibleAmount)} (×
                {previewResult.quantity})
              </p>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">
                Calculated Commission
              </span>
              <p className="text-base font-black text-emerald-500 mt-0.5">
                {formatCurrency(previewResult.calculatedCommissionAmount)}
              </p>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">Rule Applied</span>
              <p className="text-xs font-semibold text-[var(--text-secondary)] mt-0.5">
                {previewResult.reason ||
                  `${previewResult.commissionType === 'percentage' ? `${previewResult.commissionValue}%` : `${formatCurrency(previewResult.commissionValue)} / unit`}`}
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export function AddonCommissionTab({ addonId, canEdit = false }) {
  const { data, isLoading, isError, error, refetch, dataUpdatedAt } =
    useAddonCommission(addonId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        message={error?.message || 'Unable to load add-on commission rules.'}
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
              Independent Add-on Commission
            </span>
            <h3 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              Commission Configuration
            </h3>
          </div>
          <Badge variant="neutral" size="small">
            Timezone: {data?.timezone || 'Asia/Kolkata'}
          </Badge>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Add-on commission is evaluated independently of the base service&apos;s
          commission rate (Module 11 / Module 37).
        </p>
      </Card>

      <CommissionEditorForm
        key={`${addonId}:${dataUpdatedAt}`}
        addonId={addonId}
        data={data}
        canEdit={canEdit}
      />
    </div>
  );
}

export default AddonCommissionTab;
