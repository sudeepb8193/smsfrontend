import { useEffect, useState } from 'react';
import { AlertTriangle, UserCheck } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import CustomSelector from '../../../components/shared/CustomSelector';
import { useLeadLookups, useLeadMutations } from '../hooks/useLeads';
import { StaffAssigneeAvatar } from './LeadBadges';
import { extractLeadErrMsg } from '../utils/leadConstants';

export default function AssignLeadModal({
  isOpen,
  onClose,
  lead,
  orgId,
  onAssigned,
}) {
  const [staffId, setStaffId] = useState('');
  const [confirmCrossBranch, setConfirmCrossBranch] = useState(false);
  const [error, setError] = useState('');

  const { staff } = useLeadLookups(lead?.branchId, orgId);
  const { assignLead } = useLeadMutations(orgId);

  useEffect(() => {
    if (!isOpen) return;
    setStaffId(lead?.activeAssignment?.staffId || '');
    setConfirmCrossBranch(false);
    setError('');
  }, [isOpen, lead]);

  const selectedStaff = staff.find((s) => s.id === staffId);
  const isCrossBranch = Boolean(
    selectedStaff &&
      lead?.branchId &&
      !selectedStaff.branchIds?.includes(lead.branchId),
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!staffId) {
      setError('Please select a staff member to assign.');
      return;
    }
    if (isCrossBranch && !confirmCrossBranch) {
      setError('Please confirm the cross-branch assignment warning to continue.');
      return;
    }

    try {
      const res = await assignLead.mutateAsync({
        id: lead.id,
        payload: {
          staffId,
          confirmCrossBranch: isCrossBranch ? confirmCrossBranch : true,
        },
      });
      onAssigned?.(res);
      onClose?.();
    } catch (err) {
      if (err?.code === 'CROSS_BRANCH_ASSIGNMENT_CONFIRMATION_REQUIRED') {
        setError(err.message);
      } else {
        setError(extractLeadErrMsg(err, 'Failed to assign lead'));
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={lead?.activeAssignment ? 'Reassign Lead' : 'Assign Lead'}
      size="small"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={assignLead.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="assign-lead-form"
            variant="primary"
            icon={UserCheck}
            loading={assignLead.isPending}
          >
            Confirm Assignment
          </Button>
        </div>
      }
    >
      <form id="assign-lead-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
          >
            {error}
          </div>
        )}

        <div className="p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Lead</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {lead?.fullName}
            </span>
          </div>
          {lead?.branch && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">Lead Branch</span>
              <span className="font-medium text-[var(--text-primary)]">
                {lead.branch.name}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--border-color)]">
            <span className="text-[var(--text-muted)]">Current Assignee</span>
            <StaffAssigneeAvatar staff={lead?.activeAssignment?.staff} />
          </div>
        </div>

        <CustomSelector
          label="Assign To Staff Member"
          required
          isClearable={false}
          placeholder="Select eligible staff..."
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

        {isCrossBranch && (
          <div
            data-testid="cross-branch-warning"
            className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-amber-600 dark:text-amber-400">
                  Cross-Branch Assignment Warning
                </p>
                <p className="text-[var(--text-muted)] mt-0.5">
                  {selectedStaff.fullName} is based at{' '}
                  {selectedStaff.homeBranchName || 'another branch'}, not{' '}
                  {lead?.branch?.name}. Cross-branch follow-up is allowed when
                  confirmed.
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
              I understand and confirm cross-branch assignment
            </label>
          </div>
        )}
      </form>
    </Modal>
  );
}
