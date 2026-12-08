import { useMemo, useState } from 'react';
import Modal from '../../../../components/shared/Modal';
import Button from '../../../../components/shared/Button';
import Input from '../../../../components/shared/Input';
import Textarea from '../../../../components/shared/Textarea';
import CustomSelector from '../../../../components/shared/CustomSelector';
import Badge from '../../../../components/shared/Badge';
import { Building2 } from 'lucide-react';
import { sanitizeIntegerInput } from '../../utils/resourceHelpers';

function BulkCreateResourceFormBody({
  resourceTypes,
  branches,
  defaultBranchId,
  allowBranchSelect,
  onSubmit,
  onClose,
  onQuantityChange,
}) {
  const activeTypes = resourceTypes.filter((t) => t.status === 'active');

  const [resourceTypeId, setResourceTypeId] = useState(activeTypes[0]?.id || '');
  const [branchId, setBranchId] = useState(defaultBranchId || branches[0]?.id || '');
  const [startingLabel, setStartingLabel] = useState('Chair');
  const [quantity, setQuantity] = useState('4');
  const [startNumber, setStartNumber] = useState('1');
  const [capacity, setCapacity] = useState('1');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [conflicts, setConflicts] = useState([]);

  const showBranchDropdown = allowBranchSelect || !defaultBranchId;
  const activeBranchObj = branches.find((b) => b.id === branchId);
  const resolvedBranchName = activeBranchObj
    ? `${activeBranchObj.name}${activeBranchObj.code ? ` (${activeBranchObj.code})` : ''}`
    : 'Active Branch';

  const previewLabels = useMemo(() => {
    const qty = Math.min(100, Math.max(0, Number(quantity) || 0));
    const start = Math.max(1, Number(startNumber) || 1);
    const prefix = startingLabel.trim();
    if (!prefix || qty <= 0) return [];
    const list = [];
    for (let i = 0; i < Math.min(qty, 20); i++) {
      list.push(`${prefix} ${start + i}`);
    }
    if (qty > 20) {
      list.push(`... +${qty - 20} more (ending at ${prefix} ${start + qty - 1})`);
    }
    return list;
  }, [startingLabel, quantity, startNumber]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setConflicts([]);
    const nextErrors = {};

    if (!resourceTypeId) nextErrors.resourceTypeId = 'Resource type is required';
    if (!branchId) nextErrors.branchId = 'Branch is required';
    if (!startingLabel.trim()) nextErrors.startingLabel = 'Starting label prefix is required';

    const qtyNum = Number(quantity);
    if (!quantity || !Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > 100) {
      nextErrors.quantity = 'Quantity must be between 1 and 100';
    }

    const startNum = Number(startNumber);
    if (!startNumber || !Number.isInteger(startNum) || startNum < 1) {
      nextErrors.startNumber = 'Starting number must be >= 1';
    }

    const capNum = Number(capacity);
    if (!capacity || !Number.isInteger(capNum) || capNum < 1 || capNum > 500) {
      nextErrors.capacity = 'Capacity must be between 1 and 500';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit({
        resourceTypeId,
        branchId,
        startingLabel: startingLabel.trim(),
        quantity: qtyNum,
        startNumber: startNum,
        capacity: capNum,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setServerError(err?.message || 'Bulk creation failed');
      const rawConflicts = err?.details?.conflictingLabels || err?.data?.conflictingLabels || [];
      if (Array.isArray(rawConflicts)) setConflicts(rawConflicts);
    }
  };

  return (
    <form id="bulk-resource-form" onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 space-y-1">
          <div className="font-semibold">{serverError}</div>
          {conflicts.length > 0 && (
            <div className="font-mono text-[11px]">
              Conflicting labels: {conflicts.join(', ')}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <CustomSelector
          label="Resource Type"
          required
          options={activeTypes.map((t) => ({ value: t.id, label: t.name }))}
          value={resourceTypeId}
          onChange={(val) => {
            setResourceTypeId(val);
            setErrors((p) => ({ ...p, resourceTypeId: undefined }));
            const matched = activeTypes.find((t) => t.id === val);
            if (matched && (!startingLabel || activeTypes.some((t) => t.name === startingLabel))) {
              setStartingLabel(matched.name);
            }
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
              Branch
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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="col-span-2">
          <Input
            label="Starting Label Prefix"
            required
            maxLength={70}
            showCharCount
            value={startingLabel}
            onChange={(e) => {
              setStartingLabel(e.target.value);
              setErrors((p) => ({ ...p, startingLabel: undefined }));
            }}
            placeholder="e.g. Chair"
            error={errors.startingLabel}
          />
        </div>

        <Input
          label="Quantity"
          type="text"
          inputMode="numeric"
          maxLength={3}
          showCharCount
          required
          value={quantity}
          onChange={(e) => {
            const cleaned = sanitizeIntegerInput(e.target.value);
            setQuantity(cleaned);
            onQuantityChange?.(cleaned);
            setErrors((p) => ({ ...p, quantity: undefined }));
          }}
          placeholder="4"
          error={errors.quantity}
        />

        <Input
          label="Start #"
          type="text"
          inputMode="numeric"
          maxLength={4}
          showCharCount
          required
          value={startNumber}
          onChange={(e) => {
            setStartNumber(sanitizeIntegerInput(e.target.value));
            setErrors((p) => ({ ...p, startNumber: undefined }));
          }}
          placeholder="1"
          error={errors.startNumber}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Capacity Each"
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
          error={errors.capacity}
        />
        <Textarea
          label="Shared Notes (Optional)"
          rows={1}
          maxLength={255}
          showCharCount
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional notes applied to each item"
        />
      </div>

      {previewLabels.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Generated Labels Preview
          </div>
          <div className="flex flex-wrap gap-1.5">
            {previewLabels.map((lbl, idx) => (
              <Badge key={idx} variant="primary" size="small">
                {lbl}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}

export default function BulkCreateResourceModal({
  isOpen,
  onClose,
  onSubmit,
  resourceTypes = [],
  branches = [],
  defaultBranchId = '',
  allowBranchSelect = false,
  loading = false,
}) {
  const [displayQuantity, setDisplayQuantity] = useState('4');

  const handleClose = () => {
    setDisplayQuantity('4');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Bulk Create Resources"
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="bulk-resource-form" variant="primary" loading={loading}>
            Create {Number(displayQuantity) > 0 ? displayQuantity : ''} Resources
          </Button>
        </div>
      }
    >
      {isOpen && (
        <BulkCreateResourceFormBody
          key={defaultBranchId || 'default'}
          resourceTypes={resourceTypes}
          branches={branches}
          defaultBranchId={defaultBranchId}
          allowBranchSelect={allowBranchSelect}
          onSubmit={onSubmit}
          onClose={handleClose}
          onQuantityChange={setDisplayQuantity}
        />
      )}
    </Modal>
  );
}
