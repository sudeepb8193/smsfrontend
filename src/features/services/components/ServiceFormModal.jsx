import React, { useState, useEffect } from 'react';
import {
  Scissors,
  Check,
  AlertCircle,
  Clock,
  Tag,
  DollarSign,
  Percent,
  Sparkles,
  RefreshCw,
  Info,
} from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { Toggle } from '../../../components/shared/Toggle';
import { Button } from '../../../components/shared/Button';
import { ServicePortalPreview } from './ServicePortalPreview';
import { checkSlugAvailability } from '../api/servicesApi';
import { toast } from '../../../components/shared/Toast';

export const ServiceFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  categories = [],
  organizationId,
  isLoading = false,
}) => {
  const isEdit = Boolean(initialData?.id);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    categoryId: '',
    description: '',
    basePriceAmount: '',
    baseDurationMinutes: '45',
    isTaxInclusive: false,
    taxRateOverridePercentage: '',
    defaultDiscountPercentage: '0',
    onlineBookingEnabled: true,
    status: 'active',
  });

  const [errors, setErrors] = useState({});
  const [slugStatus, setSlugStatus] = useState({ checking: false, available: null, message: '' });
  const [autoSlug, setAutoSlug] = useState(!isEdit);

  // Sync form data on open / initialData change
  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        slug: initialData.slug || '',
        categoryId: initialData.categoryId || '',
        description: initialData.description || '',
        basePriceAmount: initialData.basePriceAmount ? String(initialData.basePriceAmount) : '',
        baseDurationMinutes: initialData.baseDurationMinutes ? String(initialData.baseDurationMinutes) : '45',
        isTaxInclusive: Boolean(initialData.isTaxInclusive),
        taxRateOverridePercentage: initialData.taxRateOverridePercentage !== null && initialData.taxRateOverridePercentage !== undefined
          ? String(initialData.taxRateOverridePercentage)
          : '',
        defaultDiscountPercentage: initialData.defaultDiscountPercentage !== null && initialData.defaultDiscountPercentage !== undefined
          ? String(initialData.defaultDiscountPercentage)
          : '0',
        onlineBookingEnabled: initialData.onlineBookingEnabled !== undefined ? Boolean(initialData.onlineBookingEnabled) : true,
        status: initialData.status || 'active',
      });
      setAutoSlug(false);
      setSlugStatus({ checking: false, available: true, message: 'Current slug' });
    } else {
      setFormData({
        name: '',
        slug: '',
        categoryId: categories[0]?.id || '',
        description: '',
        basePriceAmount: '',
        baseDurationMinutes: '45',
        isTaxInclusive: false,
        taxRateOverridePercentage: '',
        defaultDiscountPercentage: '0',
        onlineBookingEnabled: true,
        status: 'active',
      });
      setAutoSlug(true);
      setSlugStatus({ checking: false, available: null, message: '' });
    }
    setErrors({});
  }, [initialData, categories, isOpen]);

  // Helper to slugify text
  const slugify = (text) =>
    (text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

  // Auto-generate slug when name changes in create mode
  const handleNameChange = (e) => {
    const val = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name: val,
      ...(autoSlug ? { slug: slugify(val) } : {}),
    }));

    if (autoSlug && val.trim()) {
      debouncedCheckSlug(slugify(val));
    }
  };

  const handleSlugChange = (e) => {
    setAutoSlug(false);
    const val = slugify(e.target.value);
    setFormData((prev) => ({ ...prev, slug: val }));
    if (val.trim()) {
      debouncedCheckSlug(val);
    }
  };

  // Debounced slug availability checker
  useEffect(() => {
    let timer;
    if (formData.slug && !slugStatus.checking) {
      timer = setTimeout(async () => {
        try {
          setSlugStatus((prev) => ({ ...prev, checking: true }));
          const res = await checkSlugAvailability(formData.slug, initialData?.id, organizationId);
          setSlugStatus({
            checking: false,
            available: res.available,
            message: res.available ? 'Slug is available' : 'Slug is already in use by another service',
          });
        } catch {
          setSlugStatus({ checking: false, available: true, message: '' });
        }
      }, 400);
    }
    return () => clearTimeout(timer);
  }, [formData.slug]);

  const debouncedCheckSlug = () => {};

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Service name is required';
    if (!formData.categoryId) newErrors.categoryId = 'Service category is mandatory';
    if (!formData.slug.trim()) newErrors.slug = 'Slug is required';
    if (slugStatus.available === false) newErrors.slug = 'Slug is already taken';

    const price = Number(formData.basePriceAmount);
    if (!formData.basePriceAmount || isNaN(price) || price <= 0) {
      newErrors.basePriceAmount = 'Base price must be greater than zero';
    }

    const duration = Number(formData.baseDurationMinutes);
    if (!formData.baseDurationMinutes || isNaN(duration) || duration <= 0) {
      newErrors.baseDurationMinutes = 'Duration must be greater than zero';
    }

    if (formData.taxRateOverridePercentage !== '') {
      const tax = Number(formData.taxRateOverridePercentage);
      if (isNaN(tax) || tax < 0 || tax > 100) {
        newErrors.taxRateOverridePercentage = 'Tax rate override must be between 0 and 100%';
      }
    }

    if (formData.defaultDiscountPercentage !== '') {
      const disc = Number(formData.defaultDiscountPercentage);
      if (isNaN(disc) || disc < 0 || disc > 100) {
        newErrors.defaultDiscountPercentage = 'Discount percentage must be between 0 and 100%';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please correct the validation errors before saving.');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      slug: formData.slug.trim(),
      categoryId: formData.categoryId,
      description: formData.description.trim() || null,
      basePriceAmount: Number(formData.basePriceAmount),
      baseDurationMinutes: Math.round(Number(formData.baseDurationMinutes)),
      isTaxInclusive: formData.isTaxInclusive,
      taxRateOverridePercentage:
        formData.taxRateOverridePercentage !== '' ? Number(formData.taxRateOverridePercentage) : null,
      defaultDiscountPercentage:
        formData.defaultDiscountPercentage !== '' ? Number(formData.defaultDiscountPercentage) : 0,
      onlineBookingEnabled: formData.onlineBookingEnabled,
      status: formData.status,
    };

    onSubmit(payload);
  };

  // Find active category for preview fallback
  const selectedCategoryObj = categories.find((c) => c.id === formData.categoryId);
  const categoryThumbnailUrl =
    selectedCategoryObj?.media?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl ||
    selectedCategoryObj?.serviceCategoryMedia?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl ||
    '';

  const categoryOptions = categories.map((cat) => ({
    value: cat.id,
    label: cat.name,
  }));

  const statusOptions = [
    { value: 'active', label: 'Active (Available for booking & staff assignment)' },
    { value: 'inactive', label: 'Inactive (Temporarily hidden from portal)' },
    { value: 'discontinued', label: 'Discontinued (Permanently blocked from new bookings & staff assignments)' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Service' : 'Create New Service'}
      size="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Left Pane (Sections 1, 2, 3) */}
          <div className="lg:col-span-7 space-y-6">
            {/* SECTION 1: BASICS */}
            <div className="space-y-4 p-4 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-2">
                <Scissors className="w-4 h-4 text-primary-500" />
                1. Basics
              </h4>

              <Input
                label="Service Name *"
                placeholder="e.g. Balayage Highlights"
                value={formData.name}
                onChange={handleNameChange}
                error={errors.name}
                maxLength={150}
                showCharCount={true}
              />

              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-primary)]">
                  Service Category *
                </label>
                <CustomSelector
                  options={categoryOptions}
                  value={formData.categoryId}
                  onChange={(val) => setFormData((prev) => ({ ...prev, categoryId: val }))}
                  placeholder="Select Category"
                />
                {errors.categoryId && (
                  <p className="text-xs text-rose-500 mt-1">{errors.categoryId}</p>
                )}
              </div>

              <div>
                <Input
                  label="URL-Safe Slug *"
                  placeholder="e.g. balayage-highlights"
                  value={formData.slug}
                  onChange={handleSlugChange}
                  error={errors.slug}
                  maxLength={160}
                  showCharCount={true}
                  helperText={
                    slugStatus.checking ? (
                      <span className="flex items-center gap-1 text-[var(--text-muted)]">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Checking availability...
                      </span>
                    ) : slugStatus.available === true ? (
                      <span className="text-emerald-500 font-medium">✓ {slugStatus.message}</span>
                    ) : slugStatus.available === false ? (
                      <span className="text-rose-500 font-medium">✗ {slugStatus.message}</span>
                    ) : (
                      'Used for direct customer booking URLs'
                    )
                  }
                />
              </div>

              <Textarea
                label="Description"
                placeholder="Describe the treatment, benefits, and what customers should expect..."
                rows={3}
                value={formData.description}
                maxLength={500}
                showCharCount={true}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>

            {/* SECTION 2: PRICING & DURATION */}
            <div className="space-y-4 p-4 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-500" />
                2. Pricing & Duration
              </h4>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Base Price (₹) *"
                  type="text"
                  inputMode="decimal"
                  placeholder="500.00"
                  value={formData.basePriceAmount}
                  onChange={(e) => setFormData((prev) => ({ ...prev, basePriceAmount: e.target.value }))}
                  error={errors.basePriceAmount}
                />

                <Input
                  label="Duration (Minutes) *"
                  type="text"
                  inputMode="numeric"
                  placeholder="45"
                  value={formData.baseDurationMinutes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, baseDurationMinutes: e.target.value }))}
                  error={errors.baseDurationMinutes}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Default Discount (%)"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={formData.defaultDiscountPercentage}
                  onChange={(e) => setFormData((prev) => ({ ...prev, defaultDiscountPercentage: e.target.value }))}
                  error={errors.defaultDiscountPercentage}
                  helperText="Baked into service price"
                />

                <Input
                  label="Tax Override (%)"
                  type="text"
                  inputMode="decimal"
                  placeholder="Leave empty for org default"
                  value={formData.taxRateOverridePercentage}
                  onChange={(e) => setFormData((prev) => ({ ...prev, taxRateOverridePercentage: e.target.value }))}
                  error={errors.taxRateOverridePercentage}
                  helperText="Optional tax rate override"
                />
              </div>

              <div className="pt-2">
                <Toggle
                  label="Tax-Inclusive Pricing"
                  description="Base price already includes all applicable sales tax/GST"
                  checked={formData.isTaxInclusive}
                  onChange={(val) => setFormData((prev) => ({ ...prev, isTaxInclusive: val }))}
                />
              </div>
            </div>

            {/* SECTION 3: AVAILABILITY & STATUS */}
            <div className="space-y-4 p-4 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-500" />
                3. Availability & Status
              </h4>

              <Toggle
                label="Online Booking Enabled"
                description="When disabled, service can still be used for walk-ins and POS checkout"
                checked={formData.onlineBookingEnabled}
                onChange={(val) => setFormData((prev) => ({ ...prev, onlineBookingEnabled: val }))}
              />

              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-primary)]">
                  Service Status
                </label>
                <CustomSelector
                  options={statusOptions}
                  value={formData.status}
                  onChange={(val) => setFormData((prev) => ({ ...prev, status: val }))}
                />
              </div>

              {formData.status === 'discontinued' && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Discontinued Status:</strong> This service will remain in historical appointment reports and invoices, but will be completely blocked from new customer bookings and new staff assignments.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Form Right Pane: Live Portal Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="sticky top-0">
              <ServicePortalPreview
                name={formData.name}
                categoryName={selectedCategoryObj?.name}
                description={formData.description}
                basePrice={formData.basePriceAmount}
                durationMinutes={formData.baseDurationMinutes}
                defaultDiscount={formData.defaultDiscountPercentage}
                onlineBookingEnabled={formData.onlineBookingEnabled}
                status={formData.status}
                thumbnailUrl={initialData?.effectiveThumbnail || ''}
                categoryThumbnailUrl={categoryThumbnailUrl}
              />

              <div className="mt-4 p-3 rounded-xl bg-primary-500/5 border border-primary-500/10 text-[11px] text-[var(--text-muted)]">
                <p className="flex items-center gap-1 text-primary-500 font-bold mb-1">
                  <Sparkles className="w-3.5 h-3.5" /> Advanced Configuration
                </p>
                Branch-specific pricing overrides, multi-image galleries, branch restrictions, commission defaults, consumable products (BOM), and required resources can be managed directly on the service detail tabs after creation.
              </div>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-color)]">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isLoading}>
            {isEdit ? 'Save Changes' : 'Create Service'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
