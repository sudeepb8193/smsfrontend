import { useEffect, useState } from 'react';
import { AlertTriangle, Users } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import CustomSelector from '../../../components/shared/CustomSelector';
import { previewAssignCrossBranch } from '../api/leadsApi';
import { useLeadLookups, useLeadMutations } from '../hooks/useLeads';
import { extractLeadErrMsg } from '../utils/leadConstants';

export default function BulkAssignModal({
  isOpen,
  onClose,
  selectedLeads = [],
  orgId,
  onSuccess,
}) {
  const [staffId, setStaffId] = useState('');
  const [preview, setPreview] = useState(null);
  const [confirmCrossBranch, setConfirmCrossBranch] = useState(false);
  const [error, setError] = useState('');

  const { staff } = useLeadLookups(undefined, orgId);
  const { bulkAssign } = useLeadMutations(orgId);

  useEffect(() => {
    if (!isOpen) return;
    setStaffId('');
    setPreview(null);
    setConfirmCrossBranch(false);
    setError('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !staffId || selectedLeads.length === 0) {
      setPreview(null);
      return;
    }
    const branchIds = selectedLeads
      .map((l) => l.branchId)
      .filter(Boolean);

    let active = true;
    previewAssignCrossBranch(staffId, branchIds, orgId)
      .then((res) => {
        if (active) setPreview(res);
      })
      .catch(() => {
        if (active) setPreview(null);
      });
    return () => {
      active = false;
    };
  }, [isOpen, staffId, selectedLeads, orgId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!staffId) {
      setError('Select a target employee for bulk reassignment.');
      return;
    }
    if (preview?.isCrossBranch && !confirmCrossBranch) {
      setError('Please confirm the cross-branch assignment warning.');
      return;
    }

    try {
      const res = await bulkAssign.mutateAsync({
        leadIds: selectedLeads.map((l) => l.id),
        staffId,
        confirmCrossBranch: preview?.isCrossBranch
          ? confirmCrossBranch
          : true,
      });
      onSuccess?.(res);
      onClose?.();
    } catch (err) {
      setError(extractLeadErrMsg(err, 'Bulk reassignment failed'));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Bulk Reassign Leads"
      size="small"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={bulkAssign.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="bulk-assign-leads-form"
            variant="primary"
            icon={Users}
            loading={bulkAssign.isPending}
          >
            Reassign {selectedLeads.length} Lead(s)
          </Button>
        </div>
      }
    >
      <form
        id="bulk-assign-leads-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
          >
            {error}
          </div>
        )}

        <div className="p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">Selected Leads</span>
          <span className="font-bold text-primary-500">
            {selectedLeads.length} lead(s)
          </span>
        </div>

        <CustomSelector
          label="New Assignee"
          required
          isClearable={false}
          placeholder="Select staff member..."
          options={staff.map((s) => ({
            value: s.id,
            label: `${s.fullName}${s.homeBranchName ? ` — ${s.homeBranchName}` : ''}`,
          }))}
          value={staffId}
          onChange={(val) => {
            setStaffId(val || '');
            setConfirmCrossBranch(false);
            setError('');
          }}
        />

        {preview?.isCrossBranch && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-amber-600 dark:text-amber-400">
                  Cross-Branch Mismatch ({preview.mismatchedCount} lead
                  {preview.mismatchedCount === 1 ? '' : 's'})
                </p>
                <p className="text-[var(--text-muted)] mt-0.5">
                  {preview.staffName} does not work at the branch of{' '}
                  {preview.mismatchedCount} selected lead(s).
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer pl-6">
              <input
                type="checkbox"
                checked={confirmCrossBranch}
                onChange={(e) => {
                  setConfirmCrossBranch(e.target.checked);
                  setError('');
                }}
                className="rounded border-[var(--border-color)] text-primary-500 focus:ring-primary-500"
              />
              Confirm cross-branch reassignment
            </label>
          </div>
        )}
      </form>
    </Modal>
  );
}
