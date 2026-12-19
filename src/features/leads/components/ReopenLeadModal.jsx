import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import { useLeadMutations } from '../hooks/useLeads';

export default function ReopenLeadModal({
  isOpen,
  onClose,
  lead,
  orgId,
  onReopened,
}) {
  const { reopenLead } = useLeadMutations(orgId);

  const handleConfirm = async () => {
    try {
      const res = await reopenLead.mutateAsync({
        id: lead.id,
        payload: { targetStatus: 'contacted' },
      });
      onReopened?.(res);
      onClose?.();
    } catch {
      // handled by mutation toast
    }
  };

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onCancel={onClose}
      onConfirm={handleConfirm}
      loading={reopenLead.isPending}
      variant="primary"
      title={`Reopen Lost Lead — ${lead?.fullName || ''}`}
      message="This lead will re-enter the active pipeline in Contacted status. All previous Lost status history, lost reason, follow-up activities, and assignment history will be preserved."
      confirmText="Reopen to Contacted"
    />
  );
}
