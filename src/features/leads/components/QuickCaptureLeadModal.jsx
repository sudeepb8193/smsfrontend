import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ExternalLink, Save, UserPlus } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import CustomSelector from '../../../components/shared/CustomSelector';
import Badge from '../../../components/shared/Badge';
import {
  useLeadCustomerMatch,
  useLeadLookups,
  useLeadMutations,
} from '../hooks/useLeads';
import { LEAD_SOURCE_OPTIONS, extractLeadErrMsg } from '../utils/leadConstants';

export default function QuickCaptureLeadModal({
  isOpen,
  onClose,
  defaultBranchId = '',
  editingLead = null,
  orgId,
  onSaved,
}) {
  const isEdit = Boolean(editingLead?.id);

  const [form, setForm] = useState({
    fullName: '',
    phoneCountryCode: '+1',
    phoneNumber: '',
    email: '',
    leadSource: 'walk_in',
    sourceDetail: '',
    branchId: '',
    interestedServiceId: '',
    assignedStaffId: '',
    confirmCrossBranchAssignment: false,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [debouncedContact, setDebouncedContact] = useState({
    email: '',
    phoneNumber: '',
    phoneCountryCode: '+1',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingLead) {
      setForm({
        fullName: editingLead.fullName || '',
        phoneCountryCode: editingLead.phoneCountryCode || '+1',
        phoneNumber: editingLead.phoneNumber || '',
        email: editingLead.email || '',
        leadSource: editingLead.leadSource || 'walk_in',
        sourceDetail: editingLead.sourceDetail || '',
        branchId: editingLead.branchId || '',
        interestedServiceId: editingLead.interestedServiceId || '',
        assignedStaffId: editingLead.activeAssignment?.staffId || '',
        confirmCrossBranchAssignment: false,
      });
    } else {
      setForm({
        fullName: '',
        phoneCountryCode: '+1',
        phoneNumber: '',
        email: '',
        leadSource: 'walk_in',
        sourceDetail: '',
        branchId: defaultBranchId || '',
        interestedServiceId: '',
        assignedStaffId: '',
        confirmCrossBranchAssignment: false,
      });
    }
    setErrors({});
    setServerError('');
  }, [isOpen, editingLead, defaultBranchId]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedContact({
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        phoneCountryCode: form.phoneCountryCode.trim() || '+1',
      });
    }, 350);
    return () => clearTimeout(t);
  }, [form.email, form.phoneNumber, form.phoneCountryCode]);

  const { branches, services, staff } = useLeadLookups(form.branchId, orgId);
  const { createLead, updateLead } = useLeadMutations(orgId);

  const matchQuery = useLeadCustomerMatch(
    {
      email: debouncedContact.email,
      phoneNumber: debouncedContact.phoneNumber,
      phoneCountryCode: debouncedContact.phoneCountryCode,
      branchId: form.branchId || undefined,
    },
    isOpen && !isEdit,
    orgId,
  );

  const exactMatches = matchQuery.data?.exactMatches || [];
  const fuzzyWarnings = matchQuery.data?.fuzzyPhoneWarnings || [];
  const allMatches = [...exactMatches, ...fuzzyWarnings];

  const selectedStaff = staff.find((s) => s.id === form.assignedStaffId);
  const isCrossBranch = Boolean(
    !isEdit &&
      selectedStaff &&
      form.branchId &&
      !selectedStaff.branchIds?.includes(form.branchId),
  );

  const isPending = createLead.isPending || updateLead.isPending;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};

    const cleanName = form.fullName.trim();
    const cleanPhone = form.phoneNumber.trim();
    const cleanEmail = form.email.trim();

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters';
    }

    if (!cleanPhone && !cleanEmail) {
      nextErrors.phoneNumber = 'Provide at least a phone number or email address';
      nextErrors.email = 'Provide at least a phone number or email address';
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (cleanPhone && !/^[+\d\s\-()]{6,20}$/.test(cleanPhone)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number';
    }

    if (!form.leadSource) {
      nextErrors.leadSource = 'Lead source is required';
    }

    if (isCrossBranch && !form.confirmCrossBranchAssignment) {
      nextErrors.confirmCrossBranchAssignment =
        'Confirm cross-branch assignment to proceed';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      if (isEdit) {
        const updated = await updateLead.mutateAsync({
          id: editingLead.id,
          payload: {
            fullName: cleanName,
            phoneCountryCode: cleanPhone
              ? form.phoneCountryCode.trim() || '+1'
              : null,
            phoneNumber: cleanPhone || null,
            email: cleanEmail || null,
            leadSource: form.leadSource,
            sourceDetail: form.sourceDetail.trim() || null,
            branchId: form.branchId || null,
            interestedServiceId: form.interestedServiceId || null,
          },
        });
        onSaved?.(updated);
        onClose?.();
      } else {
        const res = await createLead.mutateAsync({
          fullName: cleanName,
          phoneCountryCode: cleanPhone
            ? form.phoneCountryCode.trim() || '+1'
            : undefined,
          phoneNumber: cleanPhone || undefined,
          email: cleanEmail || undefined,
          leadSource: form.leadSource,
          sourceDetail: form.sourceDetail.trim() || undefined,
          branchId: form.branchId || undefined,
          interestedServiceId: form.interestedServiceId || undefined,
          assignedStaffId: form.assignedStaffId || undefined,
          confirmCrossBranchAssignment: isCrossBranch
            ? Boolean(form.confirmCrossBranchAssignment)
            : undefined,
        });
        onSaved?.(res?.lead || res);
        onClose?.();
      }
    } catch (err) {
      setServerError(extractLeadErrMsg(err, 'Failed to save lead'));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Lead Details' : 'Quick-Capture Lead'}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="ghost" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="lead-quick-capture-form"
            variant="primary"
            icon={isEdit ? Save : UserPlus}
            loading={isPending}
          >
            {isEdit ? 'Save Changes' : 'Capture Lead'}
          </Button>
        </div>
      }
    >
      <form
        id="lead-quick-capture-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {serverError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
          >
            {serverError}
          </div>
        )}

        <Input
          label="Full Name"
          name="fullName"
          required
          maxLength={150}
          showCharCount
          placeholder="e.g. Priya Kapoor"
          value={form.fullName}
          error={errors.fullName}
          onChange={(e) => {
            setForm((p) => ({ ...p, fullName: e.target.value }));
            setErrors((p) => ({ ...p, fullName: undefined }));
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Country Code"
            name="phoneCountryCode"
            maxLength={5}
            placeholder="+1"
            value={form.phoneCountryCode}
            onChange={(e) =>
              setForm((p) => ({ ...p, phoneCountryCode: e.target.value }))
            }
          />
          <div className="sm:col-span-2">
            <Input
              label="Phone Number"
              name="phoneNumber"
              maxLength={20}
              showCharCount
              placeholder="e.g. 9876543210"
              value={form.phoneNumber}
              error={errors.phoneNumber}
              onChange={(e) => {
                setForm((p) => ({ ...p, phoneNumber: e.target.value }));
                setErrors((p) => ({
                  ...p,
                  phoneNumber: undefined,
                  email: undefined,
                }));
              }}
            />
          </div>
        </div>

        <Input
          label="Email Address"
          name="email"
          type="email"
          maxLength={150}
          showCharCount
          placeholder="e.g. priya@example.com"
          value={form.email}
          error={errors.email}
          onChange={(e) => {
            setForm((p) => ({ ...p, email: e.target.value }));
            setErrors((p) => ({
              ...p,
              email: undefined,
              phoneNumber: undefined,
            }));
          }}
        />

        {!isEdit && allMatches.length > 0 && (
          <div
            data-testid="lead-existing-customer-warning"
            className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  Existing Customer Match Found in Organization
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  This contact already matches an existing customer profile. You
                  can open their profile directly or still log this inquiry to
                  track the new service interest and link later.
                </p>
              </div>
            </div>
            <div className="space-y-1.5 pl-6">
              {allMatches.slice(0, 3).map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {c.fullName}
                    </span>{' '}
                    <Badge variant="neutral" size="small">
                      {c.customerCode}
                    </Badge>
                    <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                      {[c.phoneNormalized || c.phoneNumber, c.email]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  </div>
                  <Link
                    to={`/customers/${c.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-primary-500 hover:underline font-semibold shrink-0"
                  >
                    View Profile
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CustomSelector
            label="Lead Source"
            required
            isClearable={false}
            isSearchable={false}
            options={LEAD_SOURCE_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
            value={form.leadSource}
            error={errors.leadSource}
            onChange={(val) => {
              setForm((p) => ({ ...p, leadSource: val }));
              setErrors((p) => ({ ...p, leadSource: undefined }));
            }}
          />
          <Input
            label="Source Details (Optional)"
            name="sourceDetail"
            maxLength={150}
            placeholder="e.g. Instagram Ad, Referred by Maya"
            value={form.sourceDetail}
            onChange={(e) =>
              setForm((p) => ({ ...p, sourceDetail: e.target.value }))
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CustomSelector
            label="Branch (Optional)"
            placeholder="Organization-wide / Unspecified"
            options={branches.map((b) => ({
              value: b.id,
              label: b.name,
            }))}
            value={form.branchId}
            onChange={(val) =>
              setForm((p) => ({
                ...p,
                branchId: val || '',
                confirmCrossBranchAssignment: false,
              }))
            }
          />
          <CustomSelector
            label="Interested Service (Optional)"
            placeholder="Select service..."
            options={services.map((s) => ({
              value: s.id,
              label: s.name,
            }))}
            value={form.interestedServiceId}
            onChange={(val) =>
              setForm((p) => ({ ...p, interestedServiceId: val || '' }))
            }
          />
        </div>

        {!isEdit && (
          <div className="space-y-2">
            <CustomSelector
              label="Assign To Staff (Optional)"
              placeholder="Auto-assign or leave unassigned"
              options={staff.map((s) => ({
                value: s.id,
                label: `${s.fullName}${s.homeBranchName ? ` (${s.homeBranchName})` : ''}`,
              }))}
              value={form.assignedStaffId}
              onChange={(val) => {
                setForm((p) => ({
                  ...p,
                  assignedStaffId: val || '',
                  confirmCrossBranchAssignment: false,
                }));
                setErrors((p) => ({
                  ...p,
                  confirmCrossBranchAssignment: undefined,
                }));
              }}
            />

            {isCrossBranch && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Cross-Branch Assignment Warning
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {selectedStaff.fullName} does not work at the selected lead
                  branch. Cross-branch assignment is permitted, but requires
                  confirmation.
                </p>
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.confirmCrossBranchAssignment}
                    onChange={(e) => {
                      setForm((p) => ({
                        ...p,
                        confirmCrossBranchAssignment: e.target.checked,
                      }));
                      setErrors((p) => ({
                        ...p,
                        confirmCrossBranchAssignment: undefined,
                      }));
                    }}
                    className="rounded border-[var(--border-color)] text-primary-500 focus:ring-primary-500"
                  />
                  Confirm cross-branch assignment
                </label>
                {errors.confirmCrossBranchAssignment && (
                  <p className="text-xs text-rose-500">
                    {errors.confirmCrossBranchAssignment}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
