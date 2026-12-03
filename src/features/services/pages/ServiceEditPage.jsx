import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Scissors,
  DollarSign,
  Tag,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Clock,
  Layers,
  Save,
} from 'lucide-react';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { Toggle } from '../../../components/shared/Toggle';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { Skeleton } from '../../../components/shared/Skeleton';
import { ServicePortalPreview } from '../components/ServicePortalPreview';
import { useServiceDetails, useUpdateService } from '../hooks/useServices';
import { checkSlugAvailability } from '../api/servicesApi';
import { useServiceCategories } from '../../service-category/hooks/useServiceCategories';
import { useAuth } from '../../../hooks/useAuth';
import { toast } from '../../../components/shared/Toast';
import {
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  validatePrice,
  validateDuration,
  validatePercentage,
} from '../utils/serviceValidation';

export const ServiceEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const organizationId = user?.organizationId;

  const {
    data: service,
    isLoading: isServiceLoading,
    isError,
  } = useServiceDetails(id, organizationId);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    categoryId: '',
    description: '',
    basePriceAmount: '',
    baseDurationMinutes: '',
    isTaxInclusive: false,
    taxRateOverridePercentage: '',
    defaultDiscountPercentage: '',
    onlineBookingEnabled: true,
    status: 'active',
  });

  const [slugStatus, setSlugStatus] = useState({ checking: false, available: null, message: '' });
  const [errors, setErrors] = useState({});

  const { data: categoryTree = [] } = useServiceCategories({
    organizationId,
    includeInactive: false,
    enabled: !!organizationId,
  });

  const updateMutation = useUpdateService({ organizationId });

  // Sync form data once service details are loaded
  useEffect(() => {
    if (service) {
      setFormData({
        name: service.name || '',
        slug: service.slug || '',
        categoryId: service.categoryId || '',
        description: service.description || '',
        basePriceAmount: service.basePriceAmount !== undefined && service.basePriceAmount !== null ? String(service.basePriceAmount) : '',
        baseDurationMinutes: service.baseDurationMinutes !== undefined && service.baseDurationMinutes !== null ? String(service.baseDurationMinutes) : '',
        isTaxInclusive: Boolean(service.isTaxInclusive),
        taxRateOverridePercentage:
          service.taxRateOverridePercentage !== undefined && service.taxRateOverridePercentage !== null
            ? String(service.taxRateOverridePercentage)
            : '',
        defaultDiscountPercentage:
          service.defaultDiscountPercentage !== undefined && service.defaultDiscountPercentage !== null
            ? String(service.defaultDiscountPercentage)
            : '',
        onlineBookingEnabled: service.onlineBookingEnabled !== undefined ? Boolean(service.onlineBookingEnabled) : true,
        status: service.status || 'active',
      });
    }
  }, [service]);

  const categoryOptions = useMemo(() => {
    const flattenCategories = (cats, prefix = '') => {
      let result = [];
      for (const cat of cats) {
        result.push({
          value: cat.id,
          label: prefix ? `${prefix} > ${cat.name}` : cat.name,
        });
        if (cat.children && cat.children.length > 0) {
          result = result.concat(flattenCategories(cat.children, cat.name));
        }
      }
      return result;
    };
    return flattenCategories(categoryTree);
  }, [categoryTree]);

  const selectedCategoryName = useMemo(() => {
    const found = categoryOptions.find((c) => c.value === formData.categoryId);
    return found ? found.label : service?.category?.name || '';
  }, [categoryOptions, formData.categoryId, service]);

  const handleNameChange = (e) => {
    const name = e.target.value;
    setFormData((prev) => ({ ...prev, name }));
    setErrors((prev) => ({ ...prev, name: '' }));
  };

  const handleSlugChange = (e) => {
    const slug = e.target.value
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-');
    setFormData((prev) => ({ ...prev, slug }));
    setErrors((prev) => ({ ...prev, slug: '' }));
  };

  const handleRegenerateSlug = () => {
    const generated = formData.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setFormData((prev) => ({ ...prev, slug: generated }));
    setErrors((prev) => ({ ...prev, slug: '' }));
  };

  // Debounced slug uniqueness check (excluding current service id)
  useEffect(() => {
    if (!formData.slug.trim() || !organizationId || !id) {
      setSlugStatus({ checking: false, available: null, message: '' });
      return;
    }

    // If slug hasn't changed from existing service slug, it's valid
    if (formData.slug.trim() === service?.slug) {
      setSlugStatus({ checking: false, available: true, message: 'Current slug' });
      return;
    }

    const timer = setTimeout(async () => {
      setSlugStatus({ checking: true, available: null, message: 'Checking availability...' });
      try {
        const res = await checkSlugAvailability(formData.slug.trim(), id, organizationId);
        if (res.available) {
          setSlugStatus({ checking: false, available: true, message: 'Slug is available' });
        } else {
          setSlugStatus({ checking: false, available: false, message: 'Slug is already in use' });
        }
      } catch {
        setSlugStatus({ checking: false, available: null, message: '' });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [formData.slug, organizationId, id, service?.slug]);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Service name is required';
    if (!formData.categoryId) newErrors.categoryId = 'Service category is mandatory';
    if (!formData.slug.trim()) newErrors.slug = 'Slug is required';
    if (slugStatus.available === false) newErrors.slug = 'Slug is already taken';

    const priceError = validatePrice(formData.basePriceAmount, 'Base price');
    if (priceError) newErrors.basePriceAmount = priceError;

    const durationError = validateDuration(formData.baseDurationMinutes, {
      required: true,
      label: 'Duration',
    });
    if (durationError) newErrors.baseDurationMinutes = durationError;

    const taxError = validatePercentage(formData.taxRateOverridePercentage, {
      required: false,
      label: 'Tax rate override',
    });
    if (taxError) newErrors.taxRateOverridePercentage = taxError;

    const discError = validatePercentage(formData.defaultDiscountPercentage, {
      required: false,
      label: 'Discount percentage',
    });
    if (discError) newErrors.defaultDiscountPercentage = discError;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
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
        formData.taxRateOverridePercentage !== ''
          ? Number(formData.taxRateOverridePercentage)
          : null,
      defaultDiscountPercentage:
        formData.defaultDiscountPercentage !== ''
          ? Number(formData.defaultDiscountPercentage)
          : 0,
      onlineBookingEnabled: formData.onlineBookingEnabled,
      status: formData.status,
    };

    try {
      await updateMutation.mutateAsync({
        id,
        dto: payload,
      });
      toast.success('Service updated successfully!');
      navigate(`/services/${id}`);
    } catch {
      // Error handled in mutation toast
    }
  };

  if (isServiceLoading) {
    return (
      <div className="space-y-6 pb-16 max-w-7xl mx-auto">
        <Skeleton className="h-16 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-5">
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="p-8 text-center space-y-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] max-w-md mx-auto my-12">
        <h3 className="text-base font-bold text-rose-500">Service Not Found</h3>
        <p className="text-xs text-[var(--text-muted)]">
          The requested service could not be retrieved for editing.
        </p>
        <Button type="button" variant="primary" onClick={() => navigate('/services')}>
          Back to Service Catalog
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto">
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/services/${id}`)}
            className="p-2 -ml-2 rounded-xl"
            title="Back to Service Details"
          >
            <ArrowLeft className="w-5 h-5 text-[var(--text-muted)]" />
          </Button>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                Edit Service
              </h1>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                ({service.slug})
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Update catalog identity, pricing, duration, and customer booking rules.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/services/${id}`)}
            disabled={updateMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            isLoading={updateMutation.isPending}
          >
            <Save className="w-4 h-4 mr-1.5" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form Column (7 cols) */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          {/* Section 1: Basics */}
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-primary-500/10 text-primary-500">
                  <Scissors className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                  Service Identity & Basics
                </h3>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">* Mandatory fields</span>
            </div>

            <div className="space-y-4">
              <Input
                label="Service Name *"
                type="text"
                placeholder="e.g. Signature Aromatherapy Facial"
                value={formData.name}
                onChange={handleNameChange}
                error={errors.name}
                maxLength={150}
                showCharCount={true}
                required
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    URL Slug *
                  </label>
                  <button
                    type="button"
                    onClick={handleRegenerateSlug}
                    className="text-[11px] text-primary-500 hover:underline flex items-center gap-1 font-medium"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Reset to Name
                  </button>
                </div>
                <Input
                  type="text"
                  placeholder="e.g. signature-aromatherapy-facial"
                  value={formData.slug}
                  onChange={handleSlugChange}
                  error={errors.slug}
                  maxLength={160}
                  showCharCount={true}
                  helperText={
                    slugStatus.checking ? (
                      <span className="text-[var(--text-muted)] flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Checking availability...
                      </span>
                    ) : slugStatus.available === true ? (
                      <span className="text-emerald-500 flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3 h-3" /> {slugStatus.message}
                      </span>
                    ) : slugStatus.available === false ? (
                      <span className="text-rose-500 font-medium">{slugStatus.message}</span>
                    ) : (
                      'Organization-unique URL identifier used in portal bookings'
                    )
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Category *
                </label>
                <CustomSelector
                  options={categoryOptions}
                  value={formData.categoryId}
                  onChange={(val) => {
                    setFormData((prev) => ({ ...prev, categoryId: val }));
                    setErrors((prev) => ({ ...prev, categoryId: '' }));
                  }}
                  placeholder="Select a category..."
                  isSearchable
                  size="md"
                />
                {errors.categoryId && (
                  <p className="text-xs text-rose-500 mt-1 font-medium">{errors.categoryId}</p>
                )}
              </div>

              <Textarea
                label="Rich Description"
                placeholder="Describe service benefits, technique, results, and recommendations for clients..."
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                rows={4}
                maxLength={500}
                showCharCount={true}
                helperText="Displayed in the online customer booking portal and appointment cards"
              />
            </div>
          </div>

          {/* Section 2: Pricing & Duration */}
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                <DollarSign className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                Pricing & Duration
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Base Price (₹) *"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 1500"
                maxLength={11}
                value={formData.basePriceAmount}
                onChange={(e) => {
                  const val = sanitizeDecimalInput(e.target.value);
                  setFormData((prev) => ({ ...prev, basePriceAmount: val }));
                  setErrors((prev) => ({
                    ...prev,
                    basePriceAmount: val ? validatePrice(val, 'Base price') : '',
                  }));
                }}
                error={errors.basePriceAmount}
                helperText="Standard organization base rate"
                required
              />

              <Input
                label="Base Duration (Minutes) *"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 45"
                maxLength={4}
                value={formData.baseDurationMinutes}
                onChange={(e) => {
                  const val = sanitizeIntegerInput(e.target.value);
                  setFormData((prev) => ({ ...prev, baseDurationMinutes: val }));
                  setErrors((prev) => ({
                    ...prev,
                    baseDurationMinutes: val
                      ? validateDuration(val, { required: true, label: 'Duration' })
                      : '',
                  }));
                }}
                error={errors.baseDurationMinutes}
                helperText="Calendar booking duration"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <Input
                label="Default Discount (%)"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 10 (Optional)"
                maxLength={6}
                value={formData.defaultDiscountPercentage}
                onChange={(e) => {
                  const val = sanitizeDecimalInput(e.target.value);
                  setFormData((prev) => ({ ...prev, defaultDiscountPercentage: val }));
                  setErrors((prev) => ({
                    ...prev,
                    defaultDiscountPercentage: validatePercentage(val, {
                      required: false,
                      label: 'Discount percentage',
                    }),
                  }));
                }}
                error={errors.defaultDiscountPercentage}
                helperText="Catalog promotional discount"
              />

              <Input
                label="Tax Rate Override (%)"
                type="text"
                inputMode="decimal"
                placeholder="Leave blank for org default"
                maxLength={6}
                value={formData.taxRateOverridePercentage}
                onChange={(e) => {
                  const val = sanitizeDecimalInput(e.target.value);
                  setFormData((prev) => ({ ...prev, taxRateOverridePercentage: val }));
                  setErrors((prev) => ({
                    ...prev,
                    taxRateOverridePercentage: validatePercentage(val, {
                      required: false,
                      label: 'Tax rate override',
                    }),
                  }));
                }}
                error={errors.taxRateOverridePercentage}
                helperText="Override organization default tax"
              />
            </div>

            <div className="pt-2 p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <Toggle
                label="Tax-Inclusive Pricing"
                description="When enabled, the base price shown to customers already includes taxes."
                checked={formData.isTaxInclusive}
                onChange={(val) => setFormData((prev) => ({ ...prev, isTaxInclusive: val }))}
              />
            </div>
          </div>

          {/* Section 3: Availability & Status */}
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                Availability & Status
              </h3>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
                <Toggle
                  label="Online Booking Enabled"
                  description="Allow clients to discover and book this service directly from the customer web portal."
                  checked={formData.onlineBookingEnabled}
                  onChange={(val) => setFormData((prev) => ({ ...prev, onlineBookingEnabled: val }))}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Catalog Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'active', label: 'Active', desc: 'Available for booking & assignment' },
                    { id: 'inactive', label: 'Inactive', desc: 'Temporarily hidden from booking' },
                    { id: 'discontinued', label: 'Discontinued', desc: 'Retired from service menu' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, status: s.id }))}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        formData.status === s.id
                          ? 'border-primary-500 bg-primary-500/10 ring-1 ring-primary-500'
                          : 'border-[var(--border-color)] bg-[var(--bg-app)] hover:border-[var(--border-hover)]'
                      }`}
                    >
                      <span className="block text-xs font-bold text-[var(--text-primary)] capitalize">
                        {s.label}
                      </span>
                      <span className="block text-[10px] text-[var(--text-muted)] mt-0.5 leading-tight">
                        {s.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(`/services/${id}`)}
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={updateMutation.isPending}
            >
              <Save className="w-4 h-4 mr-1.5" />
              Save Changes
            </Button>
          </div>
        </form>

        {/* Right Preview Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-6">
          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary-500" />
                Live Customer Portal Preview
              </span>
              <span className="text-[10px] text-[var(--text-muted)] bg-[var(--bg-app)] px-2 py-0.5 rounded-full border border-[var(--border-color)]">
                Real-Time
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              This interactive card demonstrates how this service appears to customers browsing your online booking portal.
            </p>
          </div>

          <ServicePortalPreview
            name={formData.name || 'Service Title'}
            categoryName={selectedCategoryName || 'Category'}
            description={formData.description || 'Service description will appear here as you type...'}
            basePrice={formData.basePriceAmount || 0}
            durationMinutes={formData.baseDurationMinutes || 30}
            defaultDiscount={formData.defaultDiscountPercentage || 0}
            onlineBookingEnabled={formData.onlineBookingEnabled}
            status={formData.status}
            thumbnailUrl={service?.effectiveThumbnail || ''}
          />

          <div className="p-4 rounded-xl bg-primary-500/5 border border-primary-500/20 text-xs text-[var(--text-secondary)] space-y-2">
            <span className="font-semibold text-primary-500 block">
              Multi-Branch & Advanced Configuration
            </span>
            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              Branch-specific price overrides, media gallery uploads, staff commission rules, product consumption (BOM), and room/resource reservations can be configured from the dedicated service tabs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceEditPage;
