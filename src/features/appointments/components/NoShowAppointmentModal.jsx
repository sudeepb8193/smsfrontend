import { useState } from 'react';
import { UserX } from 'lucide-react';
import Modal from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import Textarea from '../../../components/shared/Textarea';
import Toggle from '../../../components/shared/Toggle';
import Input from '../../../components/shared/Input';
import { useAppointmentMutations, useAppointmentPolicies } from '../hooks/useAppointments';
import { formatMoney } from '../utils/appointmentConstants';

function NoShowAppointmentContent({
  isOpen,
  onClose,
  appointment,
  orgId,
  canWaiveFee,
  onMarked,
}) {
  const [notes, setNotes] = useState('');
  const [waiveFee, setWaiveFee] = useState(false);
  const [feeWaiveReason, setFeeWaiveReason] = useState('');
  const [hasValidPaymentMethod, setHasValidPaymentMethod] = useState(false);

  const { data: policies } = useAppointmentPolicies(
    appointment?.branchId,
    orgId,
    Boolean(isOpen && appointment?.branchId),
  );
  const { markNoShow } = useAppointmentMutations(orgId);

  const noShowFee = policies?.branchPolicy?.noShowFeeAmount ?? 0;
  const currencyCode = policies?.currencyCode || 'INR';

  const handleConfirm = async () => {
    if (!appointment) return;
    const updated = await markNoShow.mutateAsync({
      id: appointment.id,
      payload: {
        notes: notes.trim() || undefined,
        waiveFee: canWaiveFee ? waiveFee : false,
        feeWaiveReason: waiveFee ? feeWaiveReason.trim() || undefined : undefined,
        hasValidPaymentMethod,
      },
    });
    onMarked?.(updated);
    onClose?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Mark No-Show — ${appointment?.appointmentCode || ''}`}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="ghost" onClick={onClose} disabled={markNoShow.isPending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            icon={UserX}
            loading={markNoShow.isPending}
            onClick={handleConfirm}
          >
            Confirm No-Show
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-[var(--text-muted)]">
          Marking <strong>{appointment?.customer?.fullName}</strong> as a no-show will release reserved resources and update customer lifetime risk metrics.
        </p>

        {noShowFee > 0 && (
          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)]">
                Configured Branch No-Show Fee
              </span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {formatMoney(noShowFee, currencyCode)}
              </span>
            </div>

            {canWaiveFee && (
              <div className="flex items-center justify-between pt-2 border-t border-amber-500/20">
                <span>One-click waive fee</span>
                <Toggle size="sm" checked={waiveFee} onChange={setWaiveFee} />
              </div>
            )}

            {waiveFee ? (
              <Input
                label="Waiver Reason"
                placeholder="e.g. First-time courtesy waiver"
                value={feeWaiveReason}
                onChange={(e) => setFeeWaiveReason(e.target.value)}
                maxLength={255}
              />
            ) : (
              <div className="flex items-center justify-between pt-2 border-t border-amber-500/20">
                <span>Valid payment method on file (otherwise flagged outstanding)</span>
                <Toggle
                  size="sm"
                  checked={hasValidPaymentMethod}
                  onChange={setHasValidPaymentMethod}
                />
              </div>
            )}
          </div>
        )}

        <Textarea
          label="Notes (Optional)"
          rows={2}
          maxLength={255}
          showCharCount
          placeholder="e.g. Tried calling customer twice..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export default function NoShowAppointmentModal({
  isOpen,
  onClose,
  appointment,
  orgId,
  canWaiveFee = false,
  onMarked,
}) {
  if (!isOpen || !appointment) return null;
  return (
    <NoShowAppointmentContent
      key={appointment.id}
      isOpen={isOpen}
      onClose={onClose}
      appointment={appointment}
      orgId={orgId}
      canWaiveFee={canWaiveFee}
      onMarked={onMarked}
    />
  );
}
