import { useEffect, useState } from 'react';
import { Modal } from '../../../components/shared/Modal';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { servicePackagesApi } from '../api/servicePackagesApi';
import { useRedeemPackage } from '../hooks/useServicePackages';
import {
  generateClientIdempotencyKey,
  MAX_REDEEM_QUANTITY,
  sanitizeIntegerInput,
  validatePositiveInt,
} from '../utils/packageValidation';

function RedeemPackageForm({ onClose, purchase, defaultServiceId = '', onRedeemed }) {
  const [branches, setBranches] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [branchId, setBranchId] = useState(
    () => purchase.branch?.id || purchase.branchId || '',
  );
  const [staffId, setStaffId] = useState('');
  const [quantityUsed, setQuantityUsed] = useState('1');
  const [quantityError, setQuantityError] = useState('');
  const [idempotencyKey] = useState(() => generateClientIdempotencyKey('redeem'));

  const [serviceId, setServiceId] = useState(() => {
    const availableItems = (purchase.items || []).filter(
      (i) =>
        purchase.usageLimitType === 'unlimited_within_validity' ||
        (i.quantityRemaining ?? 0) > 0,
    );
    return defaultServiceId && availableItems.some((i) => i.serviceId === defaultServiceId)
      ? defaultServiceId
      : availableItems[0]?.serviceId || purchase.items?.[0]?.serviceId || '';
  });

  const redeemMutation = useRedeemPackage();

  useEffect(() => {
    let active = true;
    servicePackagesApi
      .lookupBranches()
      .then((list) => {
        if (active) setBranches(Array.isArray(list) ? list : []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    servicePackagesApi
      .lookupStaff(branchId || undefined)
      .then((list) => {
        if (active) setStaffList(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setStaffList([]);
      });
    return () => {
      active = false;
    };
  }, [branchId]);

  const selectedItem = (purchase.items || []).find((i) => i.serviceId === serviceId);
  const isUnlimited = purchase.usageLimitType === 'unlimited_within_validity';
  const maxQty = isUnlimited
    ? MAX_REDEEM_QUANTITY
    : Math.min(MAX_REDEEM_QUANTITY, Math.max(0, selectedItem?.quantityRemaining ?? 0));

  const serviceOptions = (purchase.items || [])
    .filter((item) => isUnlimited || (item.quantityRemaining ?? 0) > 0)
    .map((item) => ({
      value: item.serviceId,
      label: isUnlimited
        ? `${item.serviceName} (Unlimited · ${item.quantityUsed} used)`
        : `${item.serviceName} (${item.quantityRemaining}/${item.quantityIncluded} left)`,
    }));

  const branchOptions = branches.map((b) => ({
    value: b.id,
    label: b.name,
  }));

  const staffOptions = [
    { value: '', label: 'Unassigned / Front Desk Counter' },
    ...staffList.map((s) => ({
      value: s.id,
      label: `${s.displayName} (${s.employeeCode})`,
    })),
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!serviceId || !branchId) return;
    const qtyErr = validatePositiveInt(quantityUsed, {
      required: true,
      min: 1,
      max: Math.max(1, maxQty),
      label: 'Sessions to redeem',
    });
    if (qtyErr) {
      setQuantityError(qtyErr);
      return;
    }
    const res = await redeemMutation.mutateAsync({
      purchaseId: purchase.id,
      payload: {
        serviceId,
        branchId,
        ...(staffId ? { staffId } : {}),
        quantityUsed: Number(quantityUsed),
        idempotencyKey,
      },
    });
    if (onRedeemed) onRedeemed(res);
    onClose();
  };

  const footer = (
    <div className="flex items-center justify-end gap-3 w-full">
      <Button type="button" variant="secondary" onClick={onClose} disabled={redeemMutation.isPending}>
        Cancel
      </Button>
      <Button
        type="submit"
        form="redeem-package-form"
        variant="primary"
        loading={redeemMutation.isPending}
        disabled={!serviceId || !branchId || (!isUnlimited && maxQty <= 0)}
      >
        Record Redemption
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Redeem Package Session"
      size="medium"
      footer={footer}
    >
      <form id="redeem-package-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">{purchase.customer?.fullName}</strong> ·{' '}
          {purchase.packageName}
        </div>

        <CustomSelector
          label="Service to Redeem"
          required
          options={serviceOptions}
          value={serviceId}
          onChange={(val) => setServiceId(val)}
          placeholder="Select service credit"
          isClearable={false}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CustomSelector
            label="Redeeming Branch"
            required
            options={branchOptions}
            value={branchId}
            onChange={(val) => setBranchId(val)}
            placeholder="Select branch"
            isClearable={false}
          />

          <Input
            label="Sessions to Redeem"
            type="text"
            inputMode="numeric"
            maxLength={3}
            showCharCount
            required
            value={quantityUsed}
            onChange={(e) => {
              const val = sanitizeIntegerInput(e.target.value);
              setQuantityUsed(val);
              setQuantityError(
                val
                  ? validatePositiveInt(val, {
                      required: true,
                      min: 1,
                      max: Math.max(1, maxQty),
                      label: 'Sessions to redeem',
                    })
                  : 'Sessions to redeem is required',
              );
            }}
            error={quantityError}
          />
        </div>

        <CustomSelector
          label="Performing Staff (Optional)"
          options={staffOptions}
          value={staffId}
          onChange={(val) => setStaffId(val)}
          placeholder="Select stylist / therapist"
        />
      </form>
    </Modal>
  );
}

export function RedeemPackageModal({ isOpen, onClose, purchase, defaultServiceId, onRedeemed }) {
  if (!isOpen || !purchase) return null;
  return (
    <RedeemPackageForm
      key={purchase.id}
      purchase={purchase}
      defaultServiceId={defaultServiceId}
      onClose={onClose}
      onRedeemed={onRedeemed}
    />
  );
}
