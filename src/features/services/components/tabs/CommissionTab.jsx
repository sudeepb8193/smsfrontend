import React, { useState, useEffect } from 'react';
import {
  Percent,
  DollarSign,
  AlertCircle,
  Info,
  Calendar,
  Users,
  ShieldAlert,
} from 'lucide-react';
import { Toggle } from '../../../../components/shared/Toggle';
import { Input } from '../../../../components/shared/Input';
import { DatePicker } from '../../../../components/shared/DatePicker';
import { CustomSelector } from '../../../../components/shared/CustomSelector';
import { Button } from '../../../../components/shared/Button';
import { Badge } from '../../../../components/shared/Badge';
import {
  useCommissionDefaults,
  useUpdateCommissionDefaults,
} from '../../hooks/useServices';
import { toast } from '../../../../components/shared/Toast';
import {
  sanitizeDecimalInput,
  validateCommissionValue,
} from '../../utils/serviceValidation';

export const CommissionTab = ({ serviceId, organizationId }) => {
  const { data, isLoading } = useCommissionDefaults(serviceId, organizationId);
  const updateMutation = useUpdateCommissionDefaults({ serviceId, organizationId });

  const [isCommissionEligible, setIsCommissionEligible] = useState(true);
  const [commissionType, setCommissionType] = useState('percentage');
  const [commissionValue, setCommissionValue] = useState('0');
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().split('T')[0]);
  const [effectiveTo, setEffectiveTo] = useState('');
  const [warningMessage, setWarningMessage] = useState(null);

  useEffect(() => {
    if (data?.defaults) {
      setIsCommissionEligible(Boolean(data.defaults.isCommissionEligible));
      setCommissionType(data.defaults.commissionType || 'percentage');
      setCommissionValue(String(data.defaults.commissionValue || 0));
      setEffectiveFrom(
        data.defaults.effectiveFrom
          ? data.defaults.effectiveFrom.split('T')[0]
          : new Date().toISOString().split('T')[0],
      );
      setEffectiveTo(data.defaults.effectiveTo ? data.defaults.effectiveTo.split('T')[0] : '');
      setWarningMessage(null);
    }
  }, [data]);

  const staffOverrides = data?.staffOverrides || [];

  const handleSave = async (e) => {
    e.preventDefault();
    let val = 0;

    if (isCommissionEligible) {
      const commissionError = validateCommissionValue(commissionValue, commissionType);
      if (commissionError) {
        toast.error(commissionError);
        return;
      }
      val = Number(commissionValue);
    }

    try {
      const res = await updateMutation.mutateAsync({
        isCommissionEligible,
        commissionType,
        commissionValue: val,
        effectiveFrom,
        effectiveTo: effectiveTo || null,
      });

      if (res?.staffOverrideWarning) {
        setWarningMessage(res.staffOverrideWarning);
      } else {
        setWarningMessage(null);
      }
    } catch {
      // Handled in mutation onError
    }
  };

  const commissionTypeOptions = [
    { value: 'percentage', label: 'Percentage (%) of Service Amount' },
    { value: 'fixed', label: 'Fixed Flat Amount (₹) per Service Delivered' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
          Default Commission Configuration
        </span>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          Service Commission Rules
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          Define baseline commission payout for stylists delivering this service. When a stylist performs this service without an individual override, this default applies automatically.
        </p>
      </div>

      {/* Dormant Override Warning Banner */}
      {warningMessage && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-1">
            <h5 className="font-bold">Dormant Staff Overrides Notice</h5>
            <p>{warningMessage}</p>
          </div>
        </div>
      )}

      {/* Main Settings Form */}
      <form
        onSubmit={handleSave}
        className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-6"
      >
        <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
          <Toggle
            label="Commission Eligible"
            description="When disabled, this service is completely excluded from stylist commission calculations (e.g. heavily discounted loss-leader promotional add-ons)"
            checked={isCommissionEligible}
            onChange={setIsCommissionEligible}
          />
        </div>

        {isCommissionEligible ? (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-primary)]">
                  Commission Payout Type *
                </label>
                <CustomSelector
                  options={commissionTypeOptions}
                  value={commissionType}
                  onChange={setCommissionType}
                />
              </div>

              <Input
                label={
                  commissionType === 'percentage'
                    ? 'Default Commission Rate (%) *'
                    : 'Default Flat Payout (₹) *'
                }
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                maxLength={commissionType === 'percentage' ? 6 : 11}
                value={commissionValue}
                onChange={(e) => setCommissionValue(sanitizeDecimalInput(e.target.value))}
                error={
                  commissionValue
                    ? validateCommissionValue(commissionValue, commissionType)
                    : ''
                }
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DatePicker
                label="Effective From"
                value={effectiveFrom}
                onChange={(val) => setEffectiveFrom(val)}
                required
                helperText="Enables scheduling future commission changes"
              />

              <DatePicker
                label="Effective To (Optional)"
                value={effectiveTo}
                onChange={(val) => setEffectiveTo(val)}
                helperText="Leave empty for ongoing rate"
              />
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Commission Ineligible:</strong> Payout will always be ₹0.00 for this service across all staff members, overriding any individual rates.
            </div>
          </div>
        )}

        {/* Existing Staff Overrides Info */}
        <div className="pt-4 border-t border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-primary-500" />
              Existing Staff Overrides for this Service ({staffOverrides.length})
            </h4>
            <span className="text-[11px] text-[var(--text-muted)]">
              Managed in Module 06
            </span>
          </div>

          {staffOverrides.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] italic">
              No staff members have individual overrides for this service. All assigned stylists will receive this default rate.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {staffOverrides.map((so) => (
                <div
                  key={so.id}
                  className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] text-xs flex items-center justify-between"
                >
                  <span className="font-bold text-[var(--text-primary)]">
                    {so.staffName}
                  </span>
                  <Badge variant="outline" size="xs">
                    {so.commissionValue}
                    {so.commissionType === 'percentage' ? '%' : '₹'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end pt-3 border-t border-[var(--border-color)]">
          <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>
            Save Commission Defaults
          </Button>
        </div>
      </form>
    </div>
  );
};
