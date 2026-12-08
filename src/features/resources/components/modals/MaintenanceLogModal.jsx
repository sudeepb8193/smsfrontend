import { useState } from 'react';
import Modal from '../../../../components/shared/Modal';
import Button from '../../../../components/shared/Button';
import Input from '../../../../components/shared/Input';
import Textarea from '../../../../components/shared/Textarea';
import DatePicker from '../../../../components/shared/DatePicker';
import CustomSelector from '../../../../components/shared/CustomSelector';
import { AlertTriangle, Wrench } from 'lucide-react';
import {
  MAINTENANCE_STATUS_OPTIONS,
  MAINTENANCE_TYPE_OPTIONS,
  sanitizeDecimalInput,
} from '../../utils/resourceHelpers';

function MaintenanceLogFormBody({
  initialData,
  resources,
  defaultResourceId,
  onSubmit,
  onClose,
}) {
  const isEditing = Boolean(initialData?.id);
  const eligibleResources = resources.filter(
    (r) => r.status !== 'retired' || r.id === initialData?.resourceId,
  );

  const [resourceId, setResourceId] = useState(
    initialData?.resourceId || defaultResourceId || eligibleResources[0]?.id || '',
  );
  const [maintenanceType, setMaintenanceType] = useState(
    initialData?.maintenanceType || 'scheduled',
  );
  const [reportedIssue, setReportedIssue] = useState(initialData?.reportedIssue || '');
  const [startDate, setStartDate] = useState(
    initialData?.startDate || new Date().toISOString().slice(0, 10),
  );
  const [endDate, setEndDate] = useState(initialData?.endDate || '');
  const [costAmount, setCostAmount] = useState(
    initialData?.costAmount !== null && initialData?.costAmount !== undefined
      ? String(initialData.costAmount)
      : '',
  );
  const [vendorName, setVendorName] = useState(initialData?.vendorName || '');
  const [status, setStatus] = useState(initialData?.status || 'open');
  const [setUnderMaintenance, setSetUnderMaintenance] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const selectedResource = resources.find((r) => r.id === resourceId) || initialData?.resource;

  const handleTypeChange = (val) => {
    setMaintenanceType(val);
    if (!isEditing && val === 'breakdown' && selectedResource?.status === 'active') {
      setSetUnderMaintenance(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};

    if (!isEditing && !resourceId) {
      nextErrors.resourceId = 'Resource is required';
    }
    if (!startDate) {
      nextErrors.startDate = 'Start date is required';
    }
    if (endDate && startDate && endDate < startDate) {
      nextErrors.endDate = 'End date cannot be earlier than start date';
    }
    if (
      costAmount !== '' &&
      (!/^\d+(\.\d{1,2})?$/.test(costAmount) || Number(costAmount) < 0)
    ) {
      nextErrors.costAmount = 'Cost must be a valid non-negative amount (e.g. 150.00)';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      ...(isEditing ? {} : { resourceId }),
      maintenanceType,
      reportedIssue: reportedIssue.trim() || null,
      startDate,
      endDate: endDate || null,
      costAmount: costAmount !== '' ? Number(Number(costAmount).toFixed(2)) : null,
      vendorName: vendorName.trim() || null,
      status,
      ...(status !== 'completed' && setUnderMaintenance
        ? { setResourceUnderMaintenance: true }
        : {}),
    };

    try {
      await onSubmit({ id: initialData?.id, dto: payload, selectedResource });
      onClose();
    } catch (err) {
      setServerError(err?.message || 'Failed to save maintenance record');
    }
  };

  return (
    <form id="maintenance-log-form" onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <CustomSelector
          label="Resource"
          required
          disabled={isEditing}
          options={eligibleResources.map((r) => ({
            value: r.id,
            label: `${r.label} (${r.branch?.name || 'Branch'})`,
          }))}
          value={resourceId}
          onChange={(val) => {
            setResourceId(val);
            setErrors((p) => ({ ...p, resourceId: undefined }));
          }}
          isClearable={false}
          error={errors.resourceId}
        />

        <CustomSelector
          label="Maintenance Type"
          required
          options={MAINTENANCE_TYPE_OPTIONS}
          value={maintenanceType}
          onChange={handleTypeChange}
          isSearchable={false}
          isClearable={false}
        />
      </div>

      <Textarea
        label="Reported Issue / Work Description"
        rows={2}
        maxLength={255}
        showCharCount
        value={reportedIssue}
        onChange={(e) => setReportedIssue(e.target.value)}
        placeholder="e.g. Motor failure on spa bed reclines, scheduled annual calibration..."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <DatePicker
          label="Start Date"
          required
          value={startDate}
          onChange={(val) => {
            setStartDate(String(val));
            setErrors((p) => ({ ...p, startDate: undefined, endDate: undefined }));
          }}
          error={errors.startDate}
        />
        <DatePicker
          label="End Date (Optional while ongoing)"
          value={endDate}
          minDate={startDate}
          onChange={(val) => {
            setEndDate(String(val));
            setErrors((p) => ({ ...p, endDate: undefined }));
          }}
          placeholder="Ongoing if blank"
          error={errors.endDate}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label="Cost Amount"
          type="text"
          inputMode="decimal"
          maxLength={11}
          showCharCount
          value={costAmount}
          onChange={(e) => {
            setCostAmount(sanitizeDecimalInput(e.target.value));
            setErrors((p) => ({ ...p, costAmount: undefined }));
          }}
          placeholder="0.00"
          error={errors.costAmount}
        />
        <Input
          label="Vendor / Technician"
          maxLength={150}
          showCharCount
          value={vendorName}
          onChange={(e) => setVendorName(e.target.value)}
          placeholder="e.g. Apex Salon Tech"
        />
        <CustomSelector
          label="Status"
          required
          options={MAINTENANCE_STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
          isSearchable={false}
          isClearable={false}
        />
      </div>

      {status !== 'completed' && selectedResource?.status === 'active' && (
        <div
          className={`p-3.5 rounded-2xl border space-y-2 ${
            maintenanceType === 'breakdown'
              ? 'bg-amber-500/10 border-amber-500/30'
              : 'bg-[var(--bg-input)] border-[var(--border-color)]'
          }`}
        >
          <label className="flex items-start gap-2.5 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={setUnderMaintenance}
              onChange={(e) => setSetUnderMaintenance(e.target.checked)}
              className="mt-0.5 rounded border-[var(--border-color)] text-primary-600 focus:ring-primary-500"
            />
            <div>
              <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                {maintenanceType === 'breakdown' ? (
                  <AlertTriangle size={14} className="text-amber-500" />
                ) : (
                  <Wrench size={14} className="text-primary-500" />
                )}
                Set "{selectedResource.label}" status to Under Maintenance
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Recommended for breakdowns — temporarily removes this resource from new bookings until repairs finish.
              </div>
            </div>
          </label>
        </div>
      )}
    </form>
  );
}

export default function MaintenanceLogModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  resources = [],
  defaultResourceId = '',
  loading = false,
}) {
  const isEditing = Boolean(initialData?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Maintenance Event' : 'Log Maintenance Event'}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="maintenance-log-form" variant="primary" loading={loading}>
            {isEditing ? 'Save Changes' : 'Save Maintenance Event'}
          </Button>
        </div>
      }
    >
      {isOpen && (
        <MaintenanceLogFormBody
          key={`${initialData?.id || 'new'}-${defaultResourceId || ''}`}
          initialData={initialData}
          resources={resources}
          defaultResourceId={defaultResourceId}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
