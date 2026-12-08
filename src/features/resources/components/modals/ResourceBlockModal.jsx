import { useState } from 'react';
import Modal from '../../../../components/shared/Modal';
import Button from '../../../../components/shared/Button';
import DatePicker from '../../../../components/shared/DatePicker';
import TimePicker from '../../../../components/shared/TimePicker';
import Textarea from '../../../../components/shared/Textarea';
import CustomSelector from '../../../../components/shared/CustomSelector';
import { AlertTriangle, Building2, Repeat } from 'lucide-react';
import { BLOCK_REASON_OPTIONS } from '../../utils/resourceHelpers';

function ResourceBlockFormBody({
  initialData,
  prefill,
  resources,
  branches,
  currentBranchId,
  allowBranchSelect,
  onSubmit,
  onClose,
}) {
  const isEditing = Boolean(initialData?.id);
  const eligibleResources = resources.filter((r) => r.status !== 'retired');

  const resolvedInitialBranch =
    initialData?.branchId ||
    prefill?.branchId ||
    currentBranchId ||
    branches[0]?.id ||
    '';

  const branchEligibleInit = eligibleResources.filter(
    (r) => !resolvedInitialBranch || r.branchId === resolvedInitialBranch,
  );
  const resolvedInitialResourceId =
    initialData?.resourceId ||
    prefill?.resourceId ||
    branchEligibleInit[0]?.id ||
    eligibleResources[0]?.id ||
    '';

  const [isBulk, setIsBulk] = useState(false);
  const [resourceId, setResourceId] = useState(resolvedInitialResourceId);
  const [selectedResourceIds, setSelectedResourceIds] = useState(
    resolvedInitialResourceId ? [resolvedInitialResourceId] : [],
  );
  const [branchId, setBranchId] = useState(resolvedInitialBranch);
  const [blockDate, setBlockDate] = useState(
    initialData?.blockDate || prefill?.blockDate || new Date().toISOString().slice(0, 10),
  );
  const [startTime, setStartTime] = useState(
    initialData?.startTime || prefill?.startTime || '13:00',
  );
  const [endTime, setEndTime] = useState(
    initialData?.endTime || prefill?.endTime || '15:00',
  );
  const [reasonCategory, setReasonCategory] = useState(
    initialData?.reasonCategory || 'cleaning',
  );
  const [note, setNote] = useState(initialData?.note || '');
  const [isRecurring, setIsRecurring] = useState(Boolean(initialData?.isRecurring));
  const [recurrenceEndDate, setRecurrenceEndDate] = useState(
    initialData?.recurrenceEndDate || '',
  );
  const [formError, setFormError] = useState('');
  const [conflicts, setConflicts] = useState([]);

  const showBranchDropdown = !isEditing && (allowBranchSelect || !currentBranchId);

  const branchResources = eligibleResources.filter(
    (r) => !branchId || r.branchId === branchId,
  );

  const toggleResource = (id) => {
    setSelectedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setConflicts([]);

    if (!branchId) {
      setFormError('Branch is required');
      return;
    }
    if (!blockDate) {
      setFormError('Block date is required');
      return;
    }
    if (!startTime || !endTime) {
      setFormError('Start time and end time are required');
      return;
    }
    if (endTime <= startTime) {
      setFormError('End time must be later than start time');
      return;
    }
    if (isRecurring && recurrenceEndDate && recurrenceEndDate < blockDate) {
      setFormError('Recurrence end date must be on or after the block date');
      return;
    }

    try {
      if (isEditing) {
        await onSubmit({
          id: initialData.id,
          dto: {
            blockDate,
            startTime,
            endTime,
            reasonCategory,
            note: note.trim() || null,
            isRecurring,
            recurrenceEndDate: isRecurring && recurrenceEndDate ? recurrenceEndDate : null,
          },
        });
      } else if (isBulk) {
        if (selectedResourceIds.length === 0) {
          setFormError('Please select at least one resource to block');
          return;
        }
        await onSubmit({
          isBulk: true,
          dto: {
            resourceIds: selectedResourceIds,
            branchId,
            blockDate,
            startTime,
            endTime,
            reasonCategory,
            note: note.trim() || null,
            isRecurring,
            recurrenceEndDate: isRecurring && recurrenceEndDate ? recurrenceEndDate : null,
          },
        });
      } else {
        if (!resourceId) {
          setFormError('Please select a resource');
          return;
        }
        await onSubmit({
          isBulk: false,
          dto: {
            resourceId,
            branchId,
            blockDate,
            startTime,
            endTime,
            reasonCategory,
            note: note.trim() || null,
            isRecurring,
            recurrenceEndDate: isRecurring && recurrenceEndDate ? recurrenceEndDate : null,
          },
        });
      }
      onClose();
    } catch (err) {
      setFormError(err?.message || 'Failed to save resource block');
      const apptConflicts = err?.details?.conflictingAppointments || err?.data?.conflictingAppointments || [];
      const blkConflicts = err?.details?.conflictingBlocks || err?.data?.conflictingBlocks || [];
      setConflicts([...apptConflicts, ...blkConflicts]);
    }
  };

  return (
    <form id="resource-block-form" onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 space-y-1.5">
          <div className="font-semibold">{formError}</div>
          {conflicts.length > 0 && (
            <ul className="list-disc pl-4 font-mono text-[11px] space-y-0.5">
              {conflicts.map((c, idx) => (
                <li key={idx}>
                  {c.resourceLabel || 'Resource'} — {c.appointmentDate || c.blockDate} ({c.startTime}–{c.endTime})
                  {c.appointmentId ? ` [Appt #${String(c.appointmentId).slice(0, 8)}]` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!isEditing && (
        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)]">
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Resource Selection Mode
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsBulk(false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                !isBulk
                  ? 'bg-primary-500 text-white shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Single Resource
            </button>
            <button
              type="button"
              onClick={() => setIsBulk(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isBulk
                  ? 'bg-primary-500 text-white shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Multiple Resources
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-[var(--text-primary)] block mb-1.5">
            Branch
          </label>
          {showBranchDropdown ? (
            <CustomSelector
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
              value={branchId}
              onChange={(val) => {
                setBranchId(val);
                const nextList = eligibleResources.filter((r) => r.branchId === val);
                setResourceId(nextList[0]?.id || '');
                setSelectedResourceIds(nextList[0]?.id ? [nextList[0].id] : []);
              }}
              isClearable={false}
            />
          ) : (
            <div className="flex items-center gap-2 h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs font-medium text-[var(--text-primary)]">
              <Building2 size={14} className="text-primary-500 shrink-0" />
              <span className="truncate">
                {branches.find((b) => b.id === branchId)?.name || 'Active Branch'}
              </span>
            </div>
          )}
        </div>

        <DatePicker
          label="Block Date"
          required
          value={blockDate}
          onChange={(val) => setBlockDate(String(val))}
        />
      </div>

      {!isBulk ? (
        <CustomSelector
          label="Resource"
          required
          disabled={isEditing}
          options={branchResources.map((r) => ({
            value: r.id,
            label: `${r.label} (${r.resourceType?.name || 'Resource'})`,
          }))}
          value={resourceId}
          onChange={setResourceId}
          isClearable={false}
        />
      ) : (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-[var(--text-primary)]">
              Select Resources ({selectedResourceIds.length} selected) *
            </label>
            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedResourceIds(branchResources.map((r) => r.id))}
                className="text-primary-600 dark:text-primary-400 font-bold hover:underline cursor-pointer"
              >
                Select All
              </button>
              <span className="text-[var(--text-muted)]">|</span>
              <button
                type="button"
                onClick={() => setSelectedResourceIds([])}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-36 overflow-y-auto space-y-1 p-2 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)]">
            {branchResources.map((r) => {
              const selected = selectedResourceIds.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleResource(r.id)}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-primary-500/15 text-primary-700 dark:text-primary-300 border border-primary-500/30 font-bold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]'
                  }`}
                >
                  <span>{r.label}</span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {r.resourceType?.name}
                  </span>
                </button>
              );
            })}
            {branchResources.length === 0 && (
              <div className="py-3 text-center text-xs text-[var(--text-muted)]">
                No active resources available in this branch.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TimePicker
          label="Start Time"
          required
          step={15}
          timeFormat="24h"
          value={startTime}
          onChange={setStartTime}
        />
        <TimePicker
          label="End Time"
          required
          step={15}
          timeFormat="24h"
          value={endTime}
          onChange={setEndTime}
        />
      </div>

      <CustomSelector
        label="Reason Category"
        required
        options={BLOCK_REASON_OPTIONS}
        value={reasonCategory}
        onChange={setReasonCategory}
        isSearchable={false}
        isClearable={false}
      />

      <Textarea
        label="Notes"
        rows={2}
        maxLength={255}
        showCharCount
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="e.g. Deep sanitization, private bridal VIP event..."
      />

      <div className="p-3.5 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-3">
        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={isRecurring}
            onChange={(e) => setIsRecurring(e.target.checked)}
            className="rounded border-[var(--border-color)] text-primary-600 focus:ring-primary-500"
          />
          <Repeat size={14} className="text-primary-500" />
          <span>Recurring weekly block (same weekday & time)</span>
        </label>

        {isRecurring && (
          <div className="space-y-2.5">
            <DatePicker
              label="Recurrence End Date (Optional)"
              value={recurrenceEndDate}
              onChange={(val) => setRecurrenceEndDate(String(val))}
              minDate={blockDate}
              placeholder="Leave blank for ongoing recurrence"
            />

            {!recurrenceEndDate && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium">
                <AlertTriangle size={15} className="shrink-0" />
                <span>Ongoing — no end date set.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </form>
  );
}

export default function ResourceBlockModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  prefill = null,
  resources = [],
  branches = [],
  currentBranchId = '',
  allowBranchSelect = false,
  loading = false,
}) {
  const isEditing = Boolean(initialData?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Resource Block' : 'Block Resource Availability'}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="resource-block-form" variant="primary" loading={loading}>
            {isEditing ? 'Save Changes' : 'Create Resource Block'}
          </Button>
        </div>
      }
    >
      {isOpen && (
        <ResourceBlockFormBody
          key={`${initialData?.id || 'new'}-${currentBranchId || ''}-${prefill?.resourceId || ''}-${prefill?.startTime || ''}`}
          initialData={initialData}
          prefill={prefill}
          resources={resources}
          branches={branches}
          currentBranchId={currentBranchId}
          allowBranchSelect={allowBranchSelect}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
