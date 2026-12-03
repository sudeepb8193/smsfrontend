import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { Toggle } from '../../../components/shared/Toggle';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { ServicePortalPreview } from '../components/ServicePortalPreview';
import { useCreateService } from '../hooks/useServices';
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

export const ServiceCreatePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const organizationId = user?.organizationId;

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

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [slugStatus, setSlugStatus] = useState({ checking: false, available: null, message: '' });
  const [errors, setErrors] = useState({});

  const { data: categoryTree = [] } = useServiceCategories({
    organizationId,
    includeInactive: false,
    enabled: !!organizationId,
  });

  const createMutation = useCreateService({ organizationId });

  const categoryOptions = React.useMemo(() => {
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

  const selectedCategoryName = React.useMemo(() => {
    const found = categoryOptions.find((c) => c.value === formData.categoryId);
    return found ? found.label : '';
  }, [categoryOptions, formData.categoryId]);

  const handleNameChange = (e) => {
    const name = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name,
      slug: !slugManuallyEdited
        ? name
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '')
        : prev.slug,
    }));
    setErrors((prev) => ({ ...prev, name: '' }));
  };

  const handleSlugChange = (e) => {
    setSlugManuallyEdited(true);
    const slug = e.target.value
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-');
    setFormData((prev) => ({ ...prev, slug }));
    setErrors((prev) => ({ ...prev, slug: '' }));
  };

  useEffect(() => {
    if (!formData.slug.trim() || !organizationId) {
      setSlugStatus({ checking: false, available: null, message: '' });
      return;
    }

    const timer = setTimeout(async () => {
      setSlugStatus({ checking: true, available: null, message: 'Validating slug...' });
      try {
        const res = await checkSlugAvailability(formData.slug.trim(), undefined, organizationId);
        setSlugStatus({
          checking: false,
          available: res.available,
          message: res.available ? 'Slug is available' : 'Slug already in use',
        });
      } catch {
        setSlugStatus({ checking: false, available: true, message: '' });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [formData.slug, organizationId]);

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
      toast.error('Please correct the validation errors before submitting.');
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
      const created = await createMutation.mutateAsync(payload);
      toast.success('Service created successfully!');
      navigate(`/services/${created.id}`);
    } catch {
      // Error handled in mutation
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto">
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/services')}
            className="p-2 -ml-2 rounded-xl"
            title="Back to Services"
          >
            <ArrowLeft className="w-5 h-5 text-[var(--text-muted)]" />
          </Button>

          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              Create New Service
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Define catalog identity, pricing, duration, and customer booking rules.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate('/services')}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            isLoading={createMutation.isPending}
            className="shadow-sm"
          >
            <Sparkles className="w-4 h-4 mr-1.5" />
            Create Service
          </Button>
        </div>
      </div>

      {/* Main Grid: Form on Left, Live Portal Preview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          {/* SECTION 1: BASICS */}
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
              <Scissors className="w-4 h-4 text-primary-500" />
              1. Basic Information
            </h3>

            <Input
              label="Service Name *"
              placeholder="e.g. Balayage Highlights & Blowdry"
              value={formData.name}
              onChange={handleNameChange}
              error={errors.name}
              maxLength={150}
              showCharCount={true}
              required
            />

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1">
                Service Category <span className="text-rose-500">*</span>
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
                placeholder="e.g. balayage-highlights-blowdry"
                value={formData.slug}
                onChange={handleSlugChange}
                error={errors.slug}
                maxLength={160}
                showCharCount={true}
                required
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
                    'Used for customer online booking and shareable links'
                  )
                }
              />
            </div>

            <Textarea
              label="Service Description"
              placeholder="Describe the treatment, benefits, products used, and what clients should anticipate during their session..."
              rows={4}
              value={formData.description}
              maxLength={500}
              showCharCount={true}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>

          {/* SECTION 2: PRICING & DURATION */}
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
              <DollarSign className="w-4 h-4 text-emerald-500" />
              2. Pricing & Duration
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Base Price (₹) *"
                type="text"
                inputMode="decimal"
                placeholder="500.00"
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
                required
              />

              <Input
                label="Duration (Minutes) *"
                type="text"
                inputMode="numeric"
                placeholder="45"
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
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Default Discount (%)"
                type="text"
                inputMode="decimal"
                placeholder="0"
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
                helperText="Baked into service price (0-100%)"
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
                helperText="Leave empty to inherit salon default tax"
              />
            </div>

            <div className="pt-2">
              <Toggle
                label="Tax-Inclusive Pricing"
                description="When enabled, the base price shown to clients already includes applicable taxes"
                checked={formData.isTaxInclusive}
                onChange={(val) => setFormData((prev) => ({ ...prev, isTaxInclusive: val }))}
              />
            </div>
          </div>

          {/* SECTION 3: AVAILABILITY & STATUS */}
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-5">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
              <CheckCircle2 className="w-4 h-4 text-primary-500" />
              3. Availability & Catalog Status
            </h3>

            <Toggle
              label="Enable Online Booking"
              description="Allow clients to select and self-schedule this service through the online customer portal"
              checked={formData.onlineBookingEnabled}
              onChange={(val) => setFormData((prev) => ({ ...prev, onlineBookingEnabled: val }))}
            />

            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-semibold text-[var(--text-primary)]">
                Initial Status
              </label>
              <CustomSelector
                options={[
                  { value: 'active', label: 'Active (Available for appointments and catalog)' },
                  { value: 'inactive', label: 'Inactive (Temporarily hidden from new bookings)' },
                ]}
                value={formData.status}
                onChange={(val) => setFormData((prev) => ({ ...prev, status: val }))}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate('/services')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={createMutation.isPending}
              className="shadow-sm px-6"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              Create Service
            </Button>
          </div>
        </form>

        {/* Live Customer Portal Preview Column */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary-500" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Live Portal Preview
                </h3>
              </div>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                Updates in real-time
              </span>
            </div>

            <p className="text-xs text-[var(--text-muted)]">
              This interactive preview renders the service card exactly as your clients see it when booking online.
            </p>

            <ServicePortalPreview
              service={{
                name: formData.name,
                description: formData.description,
                basePriceAmount: formData.basePriceAmount,
                baseDurationMinutes: formData.baseDurationMinutes,
                defaultDiscountPercentage: formData.defaultDiscountPercentage,
                onlineBookingEnabled: formData.onlineBookingEnabled,
                status: formData.status,
                effectiveThumbnail: null,
              }}
              categoryName={selectedCategoryName}
            />
          </div>

          <div className="p-4 rounded-xl bg-primary-500/5 border border-primary-500/20 text-xs text-[var(--text-muted)] space-y-2">
            <h4 className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-primary-500" />
              Advanced Configuration Notice
            </h4>
            <p>
              Once created, you can access the service details tabs to configure branch price overrides, upload high-resolution media galleries, restrict branch availability, define stylist commission defaults, set up bill of materials (BOM), and map required equipment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceCreatePage;
