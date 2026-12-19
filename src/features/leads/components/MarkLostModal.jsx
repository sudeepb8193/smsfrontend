import { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import CustomSelector from '../../../components/shared/CustomSelector';
import { Textarea } from '../../../components/shared/Textarea';
import { useLeadMutations } from '../hooks/useLeads';
import { LOST_REASON_OPTIONS, extractLeadErrMsg } from '../utils/leadConstants';

export default function MarkLostModal({
  isOpen,
  onClose,
  lead,
  orgId,
  onMarkedLost,
}) {
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const { markLost } = useLeadMutations(orgId);

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setNotes('');
    setError('');
  }, [isOpen, lead?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!reason) {
      setError('Selecting a lost reason category is mandatory.');
      return;
    }

    try {
      const res = await markLost.mutateAsync({
        id: lead.id,
        payload: {
          lostReasonCategory: reason,
          lostReasonNotes: notes.trim() || undefined,
        },
      });
      onMarkedLost?.(res);
      onClose?.();
    } catch (err) {
      setError(extractLeadErrMsg(err, 'Failed to mark lead as Lost'));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Mark Lead Lost — ${lead?.fullName || ''}`}
      size="small"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={markLost.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="mark-lead-lost-form"
            variant="danger"
            icon={XCircle}
            loading={markLost.isPending}
          >
            Confirm Mark Lost
          </Button>
        </div>
      }
    >
      <form
        id="mark-lead-lost-form"
        onSubmit={handleSubmit}
        noValidate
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

        <CustomSelector
          label="Lost Reason Category"
          required
          isClearable={false}
          isSearchable={false}
          placeholder="Select why this lead was lost..."
          options={LOST_REASON_OPTIONS}
          value={reason}
          onChange={(val) => {
            setReason(val || '');
            setError('');
          }}
        />

        <Textarea
          label="Additional Notes (Optional)"
          name="lostReasonNotes"
          rows={3}
          maxLength={255}
          showCharCount
          placeholder="Optional context (e.g. booked with competitor, budget mismatch)..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>
    </Modal>
  );
}
