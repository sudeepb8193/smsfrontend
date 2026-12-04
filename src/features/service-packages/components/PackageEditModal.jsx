import { useState } from 'react';
import { Info, Package } from 'lucide-react';
import { toast } from '../../../components/shared/Toast';
import { Modal } from '../../../components/shared/Modal';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { DatePicker } from '../../../components/shared/DatePicker';
import { MediaUpload } from '../../../components/shared/MediaUpload';
import { Toggle } from '../../../components/shared/Toggle';
import { Skeleton } from '../../../components/shared/Skeleton';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import {
  useServicePackageDetail,
  useUpdateServicePackage,
} from '../hooks/useServicePackages';
import {
  MAX_PACKAGE_PRICE,
  MAX_VALIDITY_DAYS,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  validateDecimalAmount,
  validatePositiveInt,
} from '../utils/packageValidation';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const VALIDITY_OPTIONS = [
  { value: 'days_from_purchase', label: 'Days from Purchase' },
  { value: 'fixed_date', label: 'Fixed Calendar Date' },
];

const USAGE_OPTIONS = [
  { value: 'fixed_count', label: 'Fixed Session Counts' },
  { value: 'unlimited_within_validity', label: 'Unlimited Within Validity' },
];

export function PackageEditForm({
  pkg,
  formId = 'edit-service-package-form',
  showActions = false,
  onCancel,
  onSuccess,
}) {
  const updateMutation = useUpdateServicePackage(pkg.id);

  const [name, setName] = useState(() => pkg.name || '');
  const [slug, setSlug] = useState(() => pkg.slug || '');
  const [description, setDescription] = useState(() => pkg.description || '');
  const [packagePriceAmount, setPackagePriceAmount] = useState(() =>
    String(pkg.packagePriceAmount ?? ''),
  );
  const [validityType, setValidityType] = useState(
    () => pkg.validityType || 'days_from_purchase',
  );
  const [validityDays, setValidityDays] = useState(() => String(pkg.validityDays ?? 90));
  const [fixedExpiryDate, setFixedExpiryDate] = useState(() => pkg.fixedExpiryDate || '');
  const [usageLimitType, setUsageLimitType] = useState(() => pkg.usageLimitType || 'fixed_count');
  const [convertExistingQuantitiesToOne, setConvertExistingQuantitiesToOne] = useState(false);
  const [status, setStatus] = useState(() => pkg.status || 'active');
  const [imageUrl, setImageUrl] = useState(() => pkg.imageUrl || '');
  const [errors, setErrors] = useState({});

  const switchingUnlimitedToFixed =
    pkg.usageLimitType === 'unlimited_within_validity' && usageLimitType === 'fixed_count';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Package name is required';
    if (!slug.trim()) nextErrors.slug = 'URL slug is required';
    const priceErr = validateDecimalAmount(packagePriceAmount, {
      required: true,
      min: 0.01,
      max: MAX_PACKAGE_PRICE,
      label: 'Package price',
    });
    if (priceErr) nextErrors.packagePriceAmount = priceErr;
    if (validityType === 'days_from_purchase') {
      const daysErr = validatePositiveInt(validityDays, {
        required: true,
        min: 1,
        max: MAX_VALIDITY_DAYS,
        label: 'Validity days',
      });
      if (daysErr) nextErrors.validityDays = daysErr;
    }

    setErrors(nextErrors);
    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      toast.error(firstError);
      return;
    }
    if (switchingUnlimitedToFixed && !convertExistingQuantitiesToOne) {
      toast.error('Confirm converting existing items to 1 session before switching to Fixed Count');
      return;
    }

    const updated = await updateMutation.mutateAsync({
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      packagePriceAmount: Number(packagePriceAmount),
      validityType,
      ...(validityType === 'days_from_purchase'
        ? { validityDays: Number(validityDays) }
        : { fixedExpiryDate }),
      usageLimitType,
      ...(switchingUnlimitedToFixed ? { convertExistingQuantitiesToOne: true } : {}),
      imageUrl: imageUrl || null,
      status,
    });

    if (onSuccess) onSuccess(updated);
  };

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5">
      {(pkg.purchaseSummary?.active ?? 0) > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-primary-500/30 bg-primary-500/10 p-4 text-xs text-[var(--text-secondary)]">
          <Info className="h-4 w-4 text-primary-500 shrink-0 mt-0.5" />
          <span>
            This package has <strong className="text-[var(--text-primary)]">{pkg.purchaseSummary.active}</strong> active customer purchase(s). Price, validity, and composition edits apply only to future purchases; existing purchases stay locked to their purchase snapshots.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Package Name"
          required
          maxLength={150}
          showCharCount
          value={name}
          onChange={(e) => {
            const val = e.target.value;
            setName(val);
            if (errors.name && val.trim()) {
              setErrors((prev) => ({ ...prev, name: '' }));
            }
          }}
          error={errors.name}
        />
        <Input
          label="URL Slug"
          required
          maxLength={160}
          showCharCount
          value={slug}
          onChange={(e) => {
            const val = e.target.value;
            setSlug(val);
            if (errors.slug && val.trim()) {
              setErrors((prev) => ({ ...prev, slug: '' }));
            }
          }}
          error={errors.slug}
        />
      </div>

      <Textarea
        label="Description"
        rows={3}
        maxLength={5000}
        showCharCount
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Package Price (₹)"
          type="text"
          inputMode="decimal"
          maxLength={11}
          showCharCount
          required
          value={packagePriceAmount}
          onChange={(e) => {
            const val = sanitizeDecimalInput(e.target.value);
            setPackagePriceAmount(val);
            setErrors((prev) => ({
              ...prev,
              packagePriceAmount: val
                ? validateDecimalAmount(val, {
                    required: true,
                    min: 0.01,
                    max: MAX_PACKAGE_PRICE,
                    label: 'Package price',
                  })
                : '',
            }));
          }}
          error={errors.packagePriceAmount}
        />
        <CustomSelector
          label="Status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(val) => setStatus(val)}
          isSearchable={false}
          isClearable={false}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CustomSelector
          label="Validity Type"
          options={VALIDITY_OPTIONS}
          value={validityType}
          onChange={(val) => setValidityType(val)}
          isSearchable={false}
          isClearable={false}
        />

        {validityType === 'days_from_purchase' ? (
          <Input
            label="Validity Days"
            type="text"
            inputMode="numeric"
            maxLength={4}
            showCharCount
            required
            value={validityDays}
            onChange={(e) => {
              const val = sanitizeIntegerInput(e.target.value);
              setValidityDays(val);
              setErrors((prev) => ({
                ...prev,
                validityDays: val
                  ? validatePositiveInt(val, {
                      required: true,
                      min: 1,
                      max: MAX_VALIDITY_DAYS,
                      label: 'Validity days',
                    })
                  : '',
              }));
            }}
            error={errors.validityDays}
          />
        ) : (
          <DatePicker
            label="Fixed Expiry Date"
            required
            value={fixedExpiryDate}
            onChange={(val) => setFixedExpiryDate(val)}
          />
        )}
      </div>

      <div className="space-y-3">
        <CustomSelector
          label="Usage Limit Mode"
          options={USAGE_OPTIONS}
          value={usageLimitType}
          onChange={(val) => setUsageLimitType(val)}
          isSearchable={false}
          isClearable={false}
        />

        {switchingUnlimitedToFixed && (
          <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-600 dark:text-amber-300">
            <span>Set existing package services to 1 included session each when switching to Fixed Count</span>
            <Toggle
              size="sm"
              checked={convertExistingQuantitiesToOne}
              onChange={(val) => setConvertExistingQuantitiesToOne(val)}
            />
          </div>
        )}
      </div>

      <MediaUpload
        label="Promotional Artwork"
        folder="service-packages"
        aspectRatio="compact"
        value={imageUrl}
        onChange={(url) => setImageUrl(url)}
        placeholderIcon={Package}
      />

      {showActions && (
        <div className="flex justify-end gap-3 border-t border-[var(--border-color)] pt-4">
          {onCancel && (
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" variant="primary" loading={updateMutation.isPending}>
            Save Changes
          </Button>
        </div>
      )}
    </form>
  );
}

export function PackageEditModal({ isOpen, packageId, onClose, onUpdated }) {
  const { data: pkg, isLoading, isError, error, refetch } = useServicePackageDetail(
    isOpen ? packageId : null,
  );

  if (!isOpen || !packageId) return null;

  const formId = 'edit-package-modal-form';

  const footer = (
    <div className="flex items-center justify-end gap-3 w-full">
      <Button type="button" variant="secondary" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" form={formId} variant="primary" disabled={isLoading || isError || !pkg}>
        Save Changes
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={pkg?.name ? `Edit Package: ${pkg.name}` : 'Edit Service Package'}
      size="large"
      footer={footer}
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : isError || !pkg ? (
        <ErrorMessage
          message={
            error?.response?.data?.error?.message ||
            error?.response?.data?.message ||
            'Unable to load service package for editing.'
          }
          onRetry={refetch}
        />
      ) : (
        <PackageEditForm
          key={pkg.id}
          pkg={pkg}
          formId={formId}
          onSuccess={(updated) => {
            if (onUpdated) onUpdated(updated);
            onClose();
          }}
        />
      )}
    </Modal>
  );
}
