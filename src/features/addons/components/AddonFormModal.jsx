import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Package,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { Toggle } from '../../../components/shared/Toggle';
import { MediaUpload } from '../../../components/shared/MediaUpload';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { useDebounce } from '../../../hooks/useDebounce';
import { addonsApi } from '../api/addonsApi';
import { useSearchCatalogProducts } from '../hooks/useAddons';
import {
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  slugifyAddonName,
  validateAddonDuration,
  validateAddonPrice,
} from '../utils/addonValidation';

function buildInitialForm(initialData, isServiceAddon) {
  if (initialData) {
    return {
      name: initialData.name || '',
      slug: initialData.slug || '',
      description: initialData.description || '',
      imageUrl: initialData.imageUrl || '',
      priceAmount:
        initialData.priceAmount !== undefined && initialData.priceAmount !== null
          ? String(initialData.priceAmount)
          : '',
      durationMinutes:
        initialData.durationMinutes !== undefined &&
        initialData.durationMinutes !== null
          ? String(initialData.durationMinutes)
          : '',
      linkedProductId: initialData.linkedProductId || '',
      onlineBookingEnabled: Boolean(initialData.onlineBookingEnabled),
      status: initialData.status || 'active',
    };
  }
  return {
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    priceAmount: '',
    durationMinutes: isServiceAddon ? '15' : '',
    linkedProductId: '',
    onlineBookingEnabled: isServiceAddon,
    status: 'active',
  };
}

function AddonFormBody({
  onClose,
  onSubmit,
  effectiveType,
  initialData,
  isLoading,
}) {
  const isEdit = Boolean(initialData?.id);
  const isServiceAddon = effectiveType === 'service_addon';

  const [form, setForm] = useState(() =>
    buildInitialForm(initialData, isServiceAddon),
  );
  const [autoSlug, setAutoSlug] = useState(!isEdit);
  const [errors, setErrors] = useState({});
  const [slugResult, setSlugResult] = useState({
    slug: '',
    available: null,
    message: '',
  });
  const [productSearch, setProductSearch] = useState('');
  const debouncedProductSearch = useDebounce(productSearch, 300);
  const debouncedSlug = useDebounce(form.slug, 350);

  const { data: productSearchData, isLoading: loadingProducts } =
    useSearchCatalogProducts(debouncedProductSearch, {
      enabled: !isServiceAddon,
    });

  useEffect(() => {
    if (!debouncedSlug) return;
    let cancelled = false;
    addonsApi
      .checkSlug(debouncedSlug, initialData?.id)
      .then((res) => {
        if (cancelled) return;
        setSlugResult({
          slug: debouncedSlug,
          available: Boolean(res?.available),
          message: res?.available
            ? 'Slug is available'
            : 'Slug is already used by an active add-on',
        });
      })
      .catch(() => {
        if (!cancelled) {
          setSlugResult({ slug: debouncedSlug, available: null, message: '' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSlug, initialData?.id]);

  const slugState =
    !form.slug || !debouncedSlug
      ? { checking: false, available: null, message: '' }
      : slugResult.slug !== debouncedSlug
        ? { checking: true, available: null, message: '' }
        : {
            checking: false,
            available: slugResult.available,
            message: slugResult.message,
          };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setForm((prev) => ({
      ...prev,
      name: val,
      ...(autoSlug ? { slug: slugifyAddonName(val) } : {}),
    }));
    setErrors((prev) => ({ ...prev, name: '' }));
  };

  const handleSlugChange = (e) => {
    setAutoSlug(false);
    setForm((prev) => ({ ...prev, slug: slugifyAddonName(e.target.value) }));
    setErrors((prev) => ({ ...prev, slug: '' }));
  };

  const catalogAvailable = Boolean(productSearchData?.available);
  const catalogProducts = Array.isArray(productSearchData?.items)
    ? productSearchData.items
    : [];
  const productOptions = [
    {
      value: '',
      label: 'No linked catalog product (Service-only product upsell)',
    },
    ...catalogProducts.map((p) => ({
      value: p.id,
      label: p.sku ? `${p.name} (${p.sku})` : p.name,
    })),
  ];
  if (
    form.linkedProductId &&
    !productOptions.some((o) => o.value === form.linkedProductId)
  ) {
    productOptions.push({
      value: form.linkedProductId,
      label: initialData?.linkedProduct?.name
        ? `${initialData.linkedProduct.name}${initialData.linkedProduct.status === 'discontinued' ? ' [Discontinued]' : ''}`
        : `Linked Product (${form.linkedProductId.slice(0, 8)}...)`,
    });
  }

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Add-on name is required';
    if (!form.slug.trim()) next.slug = 'Slug is required';
    if (slugState.available === false) {
      next.slug = 'This slug is already in use';
    }
    const priceErr = validateAddonPrice(form.priceAmount);
    if (priceErr) next.priceAmount = priceErr;

    if (isServiceAddon) {
      const durErr = validateAddonDuration(form.durationMinutes, true);
      if (durErr) next.durationMinutes = durErr;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      ...(!isEdit ? { addonType: effectiveType } : {}),
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      priceAmount: Number(form.priceAmount),
      onlineBookingEnabled: Boolean(form.onlineBookingEnabled),
      status: form.status,
      ...(isServiceAddon
        ? { durationMinutes: Number(form.durationMinutes) }
        : { linkedProductId: form.linkedProductId || null }),
    };

    await onSubmit(payload);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={
        isEdit
          ? `Edit ${isServiceAddon ? 'Service Add-on' : 'Product Add-on'}`
          : `Create ${isServiceAddon ? 'Service Add-on' : 'Product Add-on'}`
      }
      size="large"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="addon-definition-form"
            variant="primary"
            loading={isLoading}
          >
            {isEdit ? 'Save Changes' : 'Create Add-on'}
          </Button>
        </div>
      }
    >
      <form
        id="addon-definition-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
          <div className="flex items-center gap-2.5">
            {isServiceAddon ? (
              <Sparkles className="w-4 h-4 text-primary-500" />
            ) : (
              <Package className="w-4 h-4 text-primary-500" />
            )}
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {isServiceAddon ? 'Service Add-on' : 'Product Add-on'}
            </span>
          </div>
          <Badge variant="primary" size="small">
            {isEdit
              ? 'Type Immutable'
              : isServiceAddon
                ? 'Adds Time + Line Item'
                : 'Checkout / Retail Upsell'}
          </Badge>
        </div>

        {isEdit && initialData?.discontinuedProductWarning && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <span>{initialData.discontinuedProductWarning}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Add-on Name"
            placeholder={
              isServiceAddon ? 'e.g. Scalp Massage' : 'e.g. Premium Conditioner'
            }
            value={form.name}
            onChange={handleNameChange}
            error={errors.name}
            maxLength={150}
            required
          />

          <div className="space-y-1">
            <Input
              label="URL Slug"
              placeholder="e.g. scalp-massage"
              value={form.slug}
              onChange={handleSlugChange}
              error={errors.slug}
              maxLength={160}
              required
            />
            {form.slug && (
              <div className="flex items-center gap-1.5 text-[11px] px-1">
                {slugState.checking ? (
                  <span className="text-[var(--text-muted)]">
                    Checking slug...
                  </span>
                ) : slugState.available === true ? (
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {slugState.message}
                  </span>
                ) : slugState.available === false ? (
                  <span className="text-rose-500 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> {slugState.message}
                  </span>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Price (₹)"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={form.priceAmount}
            onChange={(e) => {
              setForm((prev) => ({
                ...prev,
                priceAmount: sanitizeDecimalInput(e.target.value),
              }));
              setErrors((prev) => ({ ...prev, priceAmount: '' }));
            }}
            error={errors.priceAmount}
            helperText="0.00 allowed for complimentary add-ons"
            required
          />

          {isServiceAddon ? (
            <Input
              label="Duration (Minutes)"
              type="text"
              inputMode="numeric"
              placeholder="15"
              leftIcon={<Clock className="w-4 h-4 text-[var(--text-muted)]" />}
              value={form.durationMinutes}
              onChange={(e) => {
                setForm((prev) => ({
                  ...prev,
                  durationMinutes: sanitizeIntegerInput(e.target.value),
                }));
                setErrors((prev) => ({ ...prev, durationMinutes: '' }));
              }}
              error={errors.durationMinutes}
              helperText="Extends appointment slot duration"
              required
            />
          ) : (
            <CustomSelector
              label="Status"
              value={form.status}
              onChange={(val) => setForm((prev) => ({ ...prev, status: val }))}
              isSearchable={false}
              isClearable={false}
              options={[
                { value: 'active', label: 'Active (Sellable)' },
                {
                  value: 'inactive',
                  label: 'Inactive (Hidden from new bookings)',
                },
              ]}
            />
          )}
        </div>

        {!isServiceAddon && (
          <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                Linked Module 23 Catalog Product (Optional)
              </label>
              <Badge
                variant={catalogAvailable ? 'success' : 'warning'}
                size="small"
              >
                {catalogAvailable
                  ? 'Catalog Connected'
                  : 'Module 23 Catalog Pending'}
              </Badge>
            </div>

            {!catalogAvailable && (
              <div className="flex items-start gap-2 text-[11px] text-[var(--text-muted)]">
                <Info className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  Module 23 Product Catalog is not yet connected in this
                  environment. You can still create and sell this Product Add-on
                  without a linked catalog product.
                </span>
              </div>
            )}

            {catalogAvailable && (
              <Input
                placeholder="Search catalog products by name or SKU..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                leftIcon={
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                }
              />
            )}

            <CustomSelector
              options={productOptions}
              value={form.linkedProductId}
              onChange={(val) =>
                setForm((prev) => ({ ...prev, linkedProductId: val || '' }))
              }
              disabled={!catalogAvailable && !form.linkedProductId}
              placeholder={
                loadingProducts
                  ? 'Searching catalog...'
                  : 'Select catalog product (optional)...'
              }
              helperText="Discontinued products cannot be newly selected. Stock deduction follows Module 26 inventory rules when linked."
            />
          </div>
        )}

        {isServiceAddon && (
          <CustomSelector
            label="Status"
            value={form.status}
            onChange={(val) => setForm((prev) => ({ ...prev, status: val }))}
            isSearchable={false}
            isClearable={false}
            options={[
              { value: 'active', label: 'Active (Sellable)' },
              {
                value: 'inactive',
                label: 'Inactive (Hidden from new bookings)',
              },
            ]}
          />
        )}

        <Textarea
          label="Description (Optional)"
          placeholder="Short description shown to staff and customers..."
          value={form.description}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, description: e.target.value }))
          }
          maxLength={255}
          rows={2}
        />

        <MediaUpload
          label="Add-on Image (Optional)"
          folder="addons"
          aspectRatio="wide"
          value={form.imageUrl}
          onChange={(url) =>
            setForm((prev) => ({ ...prev, imageUrl: url || '' }))
          }
        />

        <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
          <Toggle
            label="Available for Online Booking"
            description="When enabled, customers can select this add-on during self-service online booking. When disabled, it is offered only by staff at desk/POS checkout."
            checked={form.onlineBookingEnabled}
            onChange={(val) =>
              setForm((prev) => ({ ...prev, onlineBookingEnabled: val }))
            }
          />
        </div>
      </form>
    </Modal>
  );
}

export function AddonFormModal({
  isOpen,
  onClose,
  onSubmit,
  addonType = 'service_addon',
  initialData = null,
  isLoading = false,
}) {
  if (!isOpen) return null;
  const effectiveType = initialData?.addonType || addonType;

  return (
    <AddonFormBody
      key={`${effectiveType}:${initialData?.id || 'new'}`}
      onClose={onClose}
      onSubmit={onSubmit}
      effectiveType={effectiveType}
      initialData={initialData}
      isLoading={isLoading}
    />
  );
}

export default AddonFormModal;
