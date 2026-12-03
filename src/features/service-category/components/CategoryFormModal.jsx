import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/shared/Modal';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { Toggle } from '../../../components/shared/Toggle';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { IconPicker, renderCategoryIcon } from '../../../components/shared/IconPicker';
import { checkSlugAvailability } from '../api/serviceCategoryApi';
import { useCreateCategory, useUpdateCategory } from '../hooks/useServiceCategories';
import { Sparkles, Layers, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const CategoryFormModal = ({
  isOpen,
  onClose,
  category = null,
  parentCategory = null,
  topLevelCategories = [],
  organizationId,
}) => {
  const isEdit = Boolean(category?.id);
  const createMutation = useCreateCategory({ organizationId });
  const updateMutation = useUpdateCategory({ organizationId });

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [description, setDescription] = useState('');
  const [iconKey, setIconKey] = useState('scissors');
  const [parentCategoryId, setParentCategoryId] = useState('');
  const [status, setStatus] = useState('active');

  const [isCheckingSlug, setIsCheckingSlug] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState(true);
  const [suggestedSlug, setSuggestedSlug] = useState('');
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);

  // Initialize form state
  useEffect(() => {
    if (category) {
      setName(category.name || '');
      setSlug(category.slug || '');
      setIsSlugManual(true);
      setDescription(category.description || '');
      setIconKey(category.iconKey || 'scissors');
      setParentCategoryId(category.parentCategoryId || '');
      setStatus(category.status || 'active');
      setSlugAvailable(true);
    } else {
      setName('');
      setSlug('');
      setIsSlugManual(false);
      setDescription('');
      setIconKey('scissors');
      setParentCategoryId(parentCategory?.id || '');
      setStatus('active');
      setSlugAvailable(true);
    }
  }, [category, parentCategory, isOpen]);

  // Auto-generate slug from name if not manually modified
  useEffect(() => {
    if (!isSlugManual && !isEdit && name.trim()) {
      const generated = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
      setSlug(generated);
    }
  }, [name, isSlugManual, isEdit]);

  // Debounced check slug availability
  useEffect(() => {
    if (!slug.trim()) {
      setSlugAvailable(true);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsCheckingSlug(true);
        const res = await checkSlugAvailability({
          slug: slug.trim(),
          excludeId: category?.id,
          organizationId,
        });
        setSlugAvailable(res.isAvailable);
        setSuggestedSlug(res.suggestedSlug || '');
      } catch (err) {
        console.error('Failed to check slug availability:', err);
      } finally {
        setIsCheckingSlug(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [slug, category?.id, organizationId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || null,
      iconKey: iconKey || 'scissors',
      parentCategoryId: parentCategoryId || null,
      status,
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: category.id, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch (err) {
      // Toast handles error display
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // Filter top-level categories available for parent selection
  const parentOptions = [
    { value: '', label: 'None (Top-Level Category)' },
    ...topLevelCategories
      .filter((cat) => !category || cat.id !== category.id)
      .map((cat) => ({
        value: cat.id,
        label: `${cat.name} (${cat.slug})`,
      })),
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Category: ${category?.name}` : parentCategory ? `New Subcategory under ${parentCategory.name}` : 'New Service Category'}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Category Name <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              {name.length}/80
            </span>
          </div>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hair Cutting, Skin Care, Manicure"
            required
            autoFocus
            maxLength={80}
          />
        </div>

        {/* Slug */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              URL-Safe Slug <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="font-mono text-[var(--text-muted)]">
                {slug.length}/90
              </span>
              {isCheckingSlug ? (
                <span className="text-[var(--text-muted)] flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Checking...
                </span>
              ) : slugAvailable ? (
                <span className="text-emerald-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Available
                </span>
              ) : (
                <span className="text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Already in use
                </span>
              )}
            </div>
          </div>
          <div className="relative">
            <Input
              value={slug}
              onChange={(e) => {
                setIsSlugManual(true);
                setSlug(e.target.value);
              }}
              placeholder="e.g. hair-cutting"
              className={!slugAvailable ? 'border-rose-500/60 focus:border-rose-500' : ''}
              required
              maxLength={90}
            />
          </div>
          {!slugAvailable && suggestedSlug && (
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Suggested available slug:{' '}
              <button
                type="button"
                onClick={() => setSlug(suggestedSlug)}
                className="text-primary-500 font-mono hover:underline cursor-pointer"
              >
                {suggestedSlug}
              </button>
            </p>
          )}
        </div>

        {/* Parent Category (2-Level Hierarchy Boundary) */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            Hierarchy Level
          </label>
          <CustomSelector
            options={parentOptions}
            value={parentCategoryId}
            onChange={(val) => setParentCategoryId(val)}
            placeholder="Select Parent Category..."
            disabled={isEdit && category?.children?.length > 0}
          />
          {isEdit && category?.children?.length > 0 && (
            <p className="mt-1 text-[11px] text-amber-500">
              This category has {category.children.length} subcategory(ies) and cannot be converted into a subcategory.
            </p>
          )}
        </div>

        {/* Curated Icon Selection */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            Category Icon
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsIconPickerOpen(!isIconPickerOpen)}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-card)] text-[var(--text-primary)] transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-primary-500/10 border border-primary-500/20 text-primary-500 flex items-center justify-center">
                {renderCategoryIcon(iconKey, 'w-5 h-5')}
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold capitalize text-[var(--text-primary)]">{iconKey || 'Select Icon'}</div>
                <div className="text-[10px] text-[var(--text-muted)]">Click to change curated icon</div>
              </div>
            </button>
          </div>
        </div>

        {/* Icon Picker Collapsible Modal */}
        {isIconPickerOpen && (
          <div className="p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2">
              <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary-500" />
                Select Curated Salon Icon
              </span>
              <button
                type="button"
                onClick={() => setIsIconPickerOpen(false)}
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Close
              </button>
            </div>
            <IconPicker
              value={iconKey}
              onChange={(newKey) => {
                setIconKey(newKey);
                setIsIconPickerOpen(false);
              }}
            />
          </div>
        )}

        {/* Description */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Description <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
            </label>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              {description.length}/255
            </span>
          </div>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description for customer browsing and staff guidelines..."
            rows={2}
            maxLength={255}
          />
        </div>

        {/* Status */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
          <div>
            <div className="text-xs font-semibold text-[var(--text-primary)]">Active Status</div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Active categories are published to the booking portal and POS
            </div>
          </div>
          <Toggle
            checked={status === 'active'}
            onChange={(checked) => setStatus(checked ? 'active' : 'inactive')}
          />
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-color)]">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting || !name.trim() || !slugAvailable}
            loading={isSubmitting}
          >
            {isEdit ? 'Save Changes' : 'Create Category'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CategoryFormModal;
