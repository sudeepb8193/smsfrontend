import { useState } from 'react';
import Modal from '../../../../components/shared/Modal';
import Button from '../../../../components/shared/Button';
import Input from '../../../../components/shared/Input';
import Textarea from '../../../../components/shared/Textarea';
import CustomSelector from '../../../../components/shared/CustomSelector';
import { Building2 } from 'lucide-react';
import { sanitizeIntegerInput } from '../../utils/resourceHelpers';

function ResourceFormBody({
  initialData,
  resourceTypes,
  branches,
  defaultBranchId,
  allowBranchSelect,
  onSubmit,
  onClose,
}) {
  const isEditing = Boolean(initialData?.id);
  const activeTypes = resourceTypes.filter(
    (t) => t.status === 'active' || t.id === initialData?.resourceTypeId,
  );

  const [label, setLabel] = useState(initialData?.label || '');
  const [resourceTypeId, setResourceTypeId] = useState(
    initialData?.resourceTypeId || activeTypes[0]?.id || '',
  );
  const [branchId, setBranchId] = useState(
    initialData?.branchId || defaultBranchId || branches[0]?.id || '',
  );
  const [capacity, setCapacity] = useState(
    initialData ? String(initialData.capacity ?? 1) : '1',
  );
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const activeBranchObj = branches.find((b) => b.id === branchId);
  const resolvedBranchName =
    initialData?.branch?.name ||
    (activeBranchObj
      ? `${activeBranchObj.name}${activeBranchObj.code ? ` (${activeBranchObj.code})` : ''}`
      : 'Active Branch');

  const showBranchDropdown = !isEditing && (allowBranchSelect || !defaultBranchId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};

    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      nextErrors.label = 'Resource label is required';
    } else if (trimmedLabel.length > 80) {
      nextErrors.label = 'Label must not exceed 80 characters';
    }

    if (!resourceTypeId) {
      nextErrors.resourceTypeId = 'Resource type is required';
    }

    if (!isEditing && !branchId) {
      nextErrors.branchId = 'Branch is required';
    }

    const capNum = Number(capacity);
    if (!capacity || !Number.isInteger(capNum) || capNum < 1 || capNum > 500) {
      nextErrors.capacity = 'Capacity must be a whole number between 1 and 500';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      if (isEditing) {
        await onSubmit({
          resourceTypeId,
          label: trimmedLabel,
          capacity: capNum,
          notes: notes.trim() || null,
        });
      } else {
        await onSubmit({
          resourceTypeId,
          branchId,
          label: trimmedLabel,
          capacity: capNum,
          notes: notes.trim() || undefined,
        });
      }
      onClose();
    } catch (err) {
      setServerError(err?.message || 'Failed to save resource');
    }
  };

  return (
    <form id="resource-form" onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Resource Label"
          name="label"
          required
          maxLength={80}
          showCharCount
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            setErrors((p) => ({ ...p, label: undefined }));
          }}
          placeholder="e.g. Chair 1 or Treatment Room A"
          error={errors.label}
        />

        <Input
          label="Capacity (Simultaneous Customers)"
          name="capacity"
          type="text"
          inputMode="numeric"
          maxLength={3}
          showCharCount
          required
          value={capacity}
          onChange={(e) => {
            setCapacity(sanitizeIntegerInput(e.target.value));
            setErrors((p) => ({ ...p, capacity: undefined }));
          }}
          placeholder="1"
          helperText="Defaults to 1 for exclusive use (max 500)"
          error={errors.capacity}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <CustomSelector
          label="Resource Type"
          required
          options={activeTypes.map((t) => ({
            value: t.id,
            label: t.status === 'inactive' ? `${t.name} (Inactive)` : t.name,
          }))}
          value={resourceTypeId}
          onChange={(val) => {
            setResourceTypeId(val);
            setErrors((p) => ({ ...p, resourceTypeId: undefined }));
          }}
          isClearable={false}
          error={errors.resourceTypeId}
        />

        {showBranchDropdown ? (
          <CustomSelector
            label="Branch"
            required
            options={branches.map((b) => ({
              value: b.id,
              label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
            }))}
            value={branchId}
            onChange={(val) => {
              setBranchId(val);
              setErrors((p) => ({ ...p, branchId: undefined }));
            }}
            isClearable={false}
            error={errors.branchId}
          />
        ) : (
          <div>
            <label className="text-xs font-semibold text-[var(--text-primary)] block mb-1.5">
              {isEditing ? 'Assigned Branch' : 'Branch'}
            </label>
            <div className="flex items-center gap-2 h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)]">
              <Building2 size={14} className="text-primary-500 shrink-0" />
              <span className="truncate">{resolvedBranchName}</span>
            </div>
            {errors.branchId && (
              <p className="text-[11px] text-rose-500 mt-1">{errors.branchId}</p>
            )}
          </div>
        )}
      </div>

      <Textarea
        label="Notes"
        name="notes"
        rows={2}
        maxLength={255}
        showCharCount
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="e.g. Chair 3 — hydraulic lever is stiff"
      />
    </form>
  );
}

export default function ResourceModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  resourceTypes = [],
  branches = [],
  defaultBranchId = '',
  allowBranchSelect = false,
  loading = false,
}) {
  const isEditing = Boolean(initialData?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Physical Resource' : 'Add Physical Resource'}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="resource-form" variant="primary" loading={loading}>
            {isEditing ? 'Save Changes' : 'Create Resource'}
          </Button>
        </div>
      }
    >
      {isOpen && (
        <ResourceFormBody
          key={`${initialData?.id || 'new'}-${defaultBranchId || ''}`}
          initialData={initialData}
          resourceTypes={resourceTypes}
          branches={branches}
          defaultBranchId={defaultBranchId}
          allowBranchSelect={allowBranchSelect}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
