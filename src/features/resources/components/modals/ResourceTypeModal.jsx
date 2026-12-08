import { useState } from 'react';
import Modal from '../../../../components/shared/Modal';
import Button from '../../../../components/shared/Button';
import Input from '../../../../components/shared/Input';
import Textarea from '../../../../components/shared/Textarea';
import CustomSelector from '../../../../components/shared/CustomSelector';
import Toggle from '../../../../components/shared/Toggle';
import { IconPicker, RESOURCE_ICON_CATALOG } from '../../../../components/shared/IconPicker';
import { RESOURCE_CATEGORY_OPTIONS } from '../../utils/resourceHelpers';

function ResourceTypeFormBody({ initialData, onSubmit, onClose }) {
  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState(initialData?.category || 'chair');
  const [description, setDescription] = useState(initialData?.description || '');
  const [iconKey, setIconKey] = useState(initialData?.iconKey || 'armchair');
  const [isActive, setIsActive] = useState(
    initialData ? initialData.status !== 'inactive' : true,
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = 'Resource type name is required';
    } else if (trimmedName.length > 100) {
      nextErrors.name = 'Name must not exceed 100 characters';
    }
    if (!category) {
      nextErrors.category = 'Category is required';
    }
    if (description.length > 255) {
      nextErrors.description = 'Description must not exceed 255 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit({
        name: trimmedName,
        category,
        description: description.trim() || undefined,
        iconKey: iconKey || 'boxes',
        status: isActive ? 'active' : 'inactive',
      });
      onClose();
    } catch (err) {
      setServerError(err?.message || 'Failed to save resource type');
    }
  };

  return (
    <form id="resource-type-form" onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Resource Type Name"
          name="name"
          required
          maxLength={100}
          showCharCount
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="e.g. Laser Equipment"
          error={errors.name}
        />

        <CustomSelector
          label="Category"
          required
          options={RESOURCE_CATEGORY_OPTIONS}
          value={category}
          onChange={(val) => {
            setCategory(val);
            setErrors((prev) => ({ ...prev, category: undefined }));
          }}
          isSearchable={false}
          isClearable={false}
          error={errors.category}
        />
      </div>

      <Textarea
        label="Description"
        name="description"
        rows={2}
        maxLength={255}
        showCharCount
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Optional description of this resource type..."
        error={errors.description}
      />

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--text-primary)] block">
          Resource Icon
        </label>
        <div className="p-3 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)]">
          <IconPicker
            catalog={RESOURCE_ICON_CATALOG}
            value={iconKey}
            onChange={setIconKey}
          />
        </div>
      </div>

      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)]">
        <div>
          <div className="text-xs font-bold text-[var(--text-primary)]">Active Status</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Inactive types cannot be selected for new service mappings or resources.
          </div>
        </div>
        <Toggle checked={isActive} onChange={setIsActive} size="sm" />
      </div>
    </form>
  );
}

export default function ResourceTypeModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  loading = false,
}) {
  const isEditing = Boolean(initialData?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Resource Type' : 'Add Resource Type'}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="resource-type-form" variant="primary" loading={loading}>
            {isEditing ? 'Save Changes' : 'Create Resource Type'}
          </Button>
        </div>
      }
    >
      {isOpen && (
        <ResourceTypeFormBody
          key={initialData?.id || 'new'}
          initialData={initialData}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
