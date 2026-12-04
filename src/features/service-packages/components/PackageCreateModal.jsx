import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from '../../../components/shared/Toast';
import { Modal } from '../../../components/shared/Modal';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { Badge } from '../../../components/shared/Badge';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { DatePicker } from '../../../components/shared/DatePicker';
import { MediaUpload } from '../../../components/shared/MediaUpload';
import { Toggle } from '../../../components/shared/Toggle';
import { EmptyState } from '../../../components/shared/EmptyState';
import { Spinner } from '../../../components/shared/Spinner';
import { CharCount } from '../../../components/shared/CharCount';
import { servicePackagesApi } from '../api/servicePackagesApi';
import { useCreateServicePackage } from '../hooks/useServicePackages';
import { PackageSavingsBadge } from './PackageSavingsBadge';
import {
  computeDraftPackageMetrics,
  formatCurrency,
  formatDurationMinutes,
  MAX_PACKAGE_PRICE,
  MAX_SESSION_QUANTITY,
  MAX_VALIDITY_DAYS,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  validateDecimalAmount,
  validatePositiveInt,
} from '../utils/packageValidation';

export function PackageCreateForm({ formId = 'create-service-package-form', onCancel, onSuccess }) {
  const createMutation = useCreateServicePackage();

  const [services, setServices] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugAvailable, setSlugAvailable] = useState(null);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [usageLimitType, setUsageLimitType] = useState('fixed_count');
  const [items, setItems] = useState([]);
  const [serviceSearch, setServiceSearch] = useState('');

  const [packagePriceAmount, setPackagePriceAmount] = useState('');
  const [validityType, setValidityType] = useState('days_from_purchase');
  const [validityDays, setValidityDays] = useState('90');
  const [fixedExpiryDate, setFixedExpiryDate] = useState('');
  const [availableEverywhere, setAvailableEverywhere] = useState(true);
  const [selectedBranchIds, setSelectedBranchIds] = useState([]);
  const [status, setStatus] = useState('active');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [svcList, branchList] = await Promise.all([
          servicePackagesApi.lookupServices({ status: 'active', limit: 100 }),
          servicePackagesApi.lookupBranches(),
        ]);
        if (!active) return;
        const normalizedSvcs = Array.isArray(svcList) ? svcList : [];
        const normalizedBranches = Array.isArray(branchList) ? branchList : [];
        setServices(normalizedSvcs);
        setBranches(normalizedBranches);
        setSelectedBranchIds(normalizedBranches.map((b) => b.id));
      } finally {
        if (active) setLoadingLookups(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!name.trim()) {
      return;
    }
    const targetSlug = slug.trim() || name.trim();
    const timer = setTimeout(async () => {
      try {
        const res = await servicePackagesApi.checkSlug(targetSlug);
        setSlugAvailable(res?.available ?? null);
      } catch {
        setSlugAvailable(null);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [name, slug]);

  const servicesMap = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services],
  );

  const metrics = useMemo(
    () =>
      computeDraftPackageMetrics({
        items,
        servicesMap,
        packagePriceAmount: packagePriceAmount || 0,
        usageLimitType,
      }),
    [items, servicesMap, packagePriceAmount, usageLimitType],
  );

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    const chosenIds = new Set(items.map((i) => i.serviceId));
    return services.filter(
      (s) =>
        !chosenIds.has(s.id) &&
        (!q || s.name.toLowerCase().includes(q) || (s.category?.name || '').toLowerCase().includes(q)),
    );
  }, [services, items, serviceSearch]);

  const handleAddService = (svc) => {
    setItems((prev) => [
      ...prev,
      {
        serviceId: svc.id,
        quantityIncluded: usageLimitType === 'fixed_count' ? 1 : null,
      },
    ]);
  };

  const handleUsageModeChange = (mode) => {
    setUsageLimitType(mode);
    setItems((prev) =>
      prev.map((i) => ({
        ...i,
        quantityIncluded: mode === 'fixed_count' ? Math.max(1, Number(i.quantityIncluded || 1)) : null,
      })),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Package name is required';
    }
    const priceErr = validateDecimalAmount(packagePriceAmount, {
      required: true,
      min: 0.01,
      max: MAX_PACKAGE_PRICE,
      label: 'Package catalog price',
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

    if (nextErrors.name) {
      toast.error(nextErrors.name);
      return;
    }
    if (items.length === 0) {
      toast.error('Add at least one service to the package');
      return;
    }
    if (usageLimitType === 'fixed_count') {
      for (const item of items) {
        const qtyErr = validatePositiveInt(item.quantityIncluded, {
          required: true,
          min: 1,
          max: MAX_SESSION_QUANTITY,
          label: 'Included session count',
        });
        if (qtyErr) {
          toast.error(qtyErr);
          return;
        }
      }
    }
    if (priceErr) {
      toast.error(priceErr);
      return;
    }
    if (nextErrors.validityDays) {
      toast.error(nextErrors.validityDays);
      return;
    }
    if (validityType === 'fixed_date' && !fixedExpiryDate) {
      toast.error('Select a fixed expiration calendar date');
      return;
    }
    if (!availableEverywhere && status === 'active' && selectedBranchIds.length === 0) {
      toast.error('Select at least one branch or enable Available Everywhere');
      return;
    }

    const numericPrice = Number(packagePriceAmount);

    const created = await createMutation.mutateAsync({
      name: name.trim(),
      ...(slug.trim() ? { slug: slug.trim() } : {}),
      description: description.trim() || null,
      packagePriceAmount: numericPrice,
      validityType,
      ...(validityType === 'days_from_purchase'
        ? { validityDays: Number(validityDays) }
        : { fixedExpiryDate }),
      usageLimitType,
      availableEverywhere,
      ...(!availableEverywhere ? { branchIds: selectedBranchIds } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      status,
      items: items.map((i) => ({
        serviceId: i.serviceId,
        quantityIncluded: usageLimitType === 'fixed_count' ? Number(i.quantityIncluded) : null,
      })),
    });

    if (onSuccess) onSuccess(created);
  };

  const statusOptions = [
    { value: 'active', label: 'Active (Sellable)' },
    { value: 'inactive', label: 'Inactive Draft' },
  ];

  const validityOptions = [
    { value: 'days_from_purchase', label: 'Days from Purchase Date' },
    { value: 'fixed_date', label: 'Fixed Calendar Expiration Date' },
  ];

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-6">
      {/* Section 1: Package Identity & Media */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          1. Package Identity & Artwork
        </h4>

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
            placeholder="e.g., Bridal Glow & Hair Spa Pack"
          />

          <Input
            label="URL Slug (Optional)"
            maxLength={160}
            showCharCount
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto-generated-from-name"
            helperText={
              name.trim() && slugAvailable !== null
                ? slugAvailable
                  ? 'Slug is available'
                  : 'Slug already exists; a unique suffix will be added'
                : 'Leave blank to generate automatically'
            }
          />
        </div>

        <Textarea
          label="Description"
          rows={2}
          maxLength={5000}
          showCharCount
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe included treatments, ideal customer profile, and redemption highlights..."
        />

        <MediaUpload
          label="Promotional Package Image (Optional)"
          folder="service-packages"
          aspectRatio="compact"
          value={imageUrl}
          onChange={(url) => setImageUrl(url)}
          placeholderIcon={Package}
        />
      </div>

      {/* Section 2: Services & Quantities */}
      <div className="space-y-4 border-t border-[var(--border-color)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              2. Included Services & Session Limits
            </h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Select services and choose fixed session counts or unlimited access within validity.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-1 gap-1">
            <Button
              type="button"
              size="small"
              variant={usageLimitType === 'fixed_count' ? 'primary' : 'ghost'}
              onClick={() => handleUsageModeChange('fixed_count')}
            >
              Fixed Sessions
            </Button>
            <Button
              type="button"
              size="small"
              variant={usageLimitType === 'unlimited_within_validity' ? 'primary' : 'ghost'}
              onClick={() => handleUsageModeChange('unlimited_within_validity')}
            >
              Unlimited Validity
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Picker */}
          <div className="space-y-2">
            <Input
              value={serviceSearch}
              onChange={(e) => setServiceSearch(e.target.value)}
              placeholder="Search active services to add..."
              icon={Search}
            />
            <div className="max-h-52 overflow-y-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] divide-y divide-[var(--border-color)]">
              {loadingLookups ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--text-muted)]">
                  <Spinner size="small" /> Loading catalog services...
                </div>
              ) : filteredServices.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No services available"
                    description="All active matching services are already selected."
                    className="p-4"
                  />
                </div>
              ) : (
                filteredServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-card-hover)] transition-colors"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {svc.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {formatCurrency(svc.basePriceAmount)} · {svc.baseDurationMinutes}m
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      icon={Plus}
                      onClick={() => handleAddService(svc)}
                    >
                      Add
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Selected Services */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                Selected Services ({items.length})
              </span>
              <span className="text-[var(--text-muted)]">
                Catalog Sum:{' '}
                <strong className="text-[var(--text-primary)]">
                  {formatCurrency(metrics.catalogValueAmount)}
                </strong>
              </span>
            </div>

            {items.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No services added"
                description="Pick services from the left list to compose this package."
                className="p-6"
              />
            ) : (
              <div className="max-h-52 overflow-y-auto space-y-2">
                {items.map((item) => {
                  const svc = servicesMap.get(item.serviceId);
                  return (
                    <div
                      key={item.serviceId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {svc?.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {formatCurrency(svc?.basePriceAmount)} per session
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {usageLimitType === 'fixed_count' ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              aria-label={`${svc?.name || 'Service'} session count`}
                              value={item.quantityIncluded ?? ''}
                              onChange={(e) => {
                                const val = sanitizeIntegerInput(e.target.value);
                                setItems((prev) =>
                                  prev.map((x) =>
                                    x.serviceId === item.serviceId
                                      ? { ...x, quantityIncluded: val }
                                      : x,
                                  ),
                                );
                              }}
                              className={`w-16 rounded-lg border ${
                                validatePositiveInt(item.quantityIncluded, {
                                  required: true,
                                  min: 1,
                                  max: MAX_SESSION_QUANTITY,
                                  label: 'Session count',
                                })
                                  ? 'border-rose-500'
                                  : 'border-[var(--border-color)] focus:border-primary-500'
                              } bg-[var(--bg-input)] text-[var(--text-primary)] px-2 py-1 text-center text-xs font-bold outline-none`}
                            />
                            <CharCount current={String(item.quantityIncluded ?? '')} max={4} />
                          </div>
                        ) : (
                          <Badge variant="primary" size="small">
                            Unlimited
                          </Badge>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="small"
                          icon={Trash2}
                          className="text-rose-500 hover:bg-rose-500/10"
                          onClick={() =>
                            setItems((prev) =>
                              prev.filter((x) => x.serviceId !== item.serviceId),
                            )
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {items.length > 0 && (
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] px-3 py-2 text-[11px] text-[var(--text-secondary)] flex justify-between">
                <span>
                  Duration:{' '}
                  <strong>{formatDurationMinutes(metrics.estimatedTotalDurationMinutes)}</strong>
                </span>
                <span>
                  {metrics.totalSessionsIncluded !== null
                    ? `${metrics.totalSessionsIncluded} total sessions`
                    : 'Unlimited usage'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Pricing, Validity & Branches */}
      <div className="space-y-4 border-t border-[var(--border-color)] pt-5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          3. Pricing, Validity & Branch Availability
        </h4>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Input
              label="Package Selling Price (₹)"
              type="text"
              inputMode="decimal"
              maxLength={11}
              showCharCount
              required
              placeholder={
                metrics.catalogValueAmount > 0
                  ? String(Math.max(1, Math.round(metrics.catalogValueAmount * 0.85)))
                  : '1499.00'
              }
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
                        label: 'Package catalog price',
                      })
                    : '',
                }));
              }}
              error={errors.packagePriceAmount}
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[var(--text-muted)]">
                Catalog Value:{' '}
                <strong className="text-[var(--text-primary)]">
                  {formatCurrency(metrics.catalogValueAmount)}
                </strong>
              </span>
              <PackageSavingsBadge metrics={metrics} size="small" />
            </div>
          </div>

          <CustomSelector
            label="Catalog Status"
            options={statusOptions}
            value={status}
            onChange={(val) => setStatus(val)}
            isSearchable={false}
            isClearable={false}
          />
        </div>

        {metrics.isCatalogLowerThanPackagePrice && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              Package selling price ({formatCurrency(metrics.packagePriceAmount)}) exceeds combined individual catalog value ({formatCurrency(metrics.catalogValueAmount)}).
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CustomSelector
            label="Validity Rule Type"
            options={validityOptions}
            value={validityType}
            onChange={(val) => setValidityType(val)}
            isSearchable={false}
            isClearable={false}
          />

          {validityType === 'days_from_purchase' ? (
            <Input
              label="Validity Period (Days)"
              type="text"
              inputMode="numeric"
              maxLength={4}
              showCharCount
              required
              placeholder="90"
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
              label="Fixed Expiration Date"
              required
              minDate={new Date().toISOString().slice(0, 10)}
              value={fixedExpiryDate}
              onChange={(val) => setFixedExpiryDate(val)}
            />
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">Branch Availability</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Allow all active branches or restrict to selected branches.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Available Everywhere
              </span>
              <Toggle
                size="sm"
                checked={availableEverywhere}
                onChange={(checked) => setAvailableEverywhere(checked)}
              />
            </div>
          </div>

          {!availableEverywhere && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-2">
              {branches.map((b) => {
                const checked = selectedBranchIds.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-card)] px-3 py-2 border border-[var(--border-color)]"
                  >
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {b.name}
                    </span>
                    <Toggle
                      size="sm"
                      checked={checked}
                      onChange={(val) => {
                        if (val) {
                          setSelectedBranchIds((prev) => [...prev, b.id]);
                        } else {
                          setSelectedBranchIds((prev) => prev.filter((id) => id !== b.id));
                        }
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Inline footer if rendered standalone outside Modal */}
      {onCancel && (
        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-color)] pt-4">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={createMutation.isPending}>
            Create Service Package
          </Button>
        </div>
      )}
    </form>
  );
}

export function PackageCreateModal({ isOpen, onClose, onCreated }) {
  if (!isOpen) return null;

  const formId = 'create-package-modal-form';

  const footer = (
    <div className="flex items-center justify-end gap-3 w-full">
      <Button type="button" variant="secondary" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" form={formId} variant="primary">
        Create Service Package
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Service Package"
      size="large"
      footer={footer}
    >
      <PackageCreateForm
        formId={formId}
        onSuccess={(created) => {
          if (onCreated) onCreated(created);
          onClose();
        }}
      />
    </Modal>
  );
}
