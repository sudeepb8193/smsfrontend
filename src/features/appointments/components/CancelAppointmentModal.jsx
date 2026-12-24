import { useState } from 'react';
import { XCircle } from 'lucide-react';
import Modal from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import CustomSelector from '../../../components/shared/CustomSelector';
import Textarea from '../../../components/shared/Textarea';
import Toggle from '../../../components/shared/Toggle';
import Input from '../../../components/shared/Input';
import { useAppointmentMutations, useAppointmentPolicies } from '../hooks/useAppointments';
import {
  CANCELLATION_REASON_OPTIONS,
  formatMoney,
} from '../utils/appointmentConstants';

function CancelAppointmentContent({
  isOpen,
  onClose,
  appointment,
  orgId,
  isPortal,
  canWaiveFee,
  onCancelled,
}) {
  const [reason, setReason] = useState('customer_request');
  const [notes, setNotes] = useState('');
  const [waiveFee, setWaiveFee] = useState(false);
  const [feeWaiveReason, setFeeWaiveReason] = useState('');
  const [hasValidPaymentMethod, setHasValidPaymentMethod] = useState(true);

  const { data: policies } = useAppointmentPolicies(
    appointment?.branchId,
    orgId,
    Boolean(isOpen && appointment?.branchId && !isPortal),
  );
  const { cancel } = useAppointmentMutations(orgId);

  const branchFee = policies?.branchPolicy?.cancellationFeeAmount ?? 0;
  const currencyCode = policies?.currencyCode || 'INR';

  const handleSubmit = async () => {
    if (!appointment || !reason) return;
    const updated = await cancel.mutateAsync({
      id: appointment.id,
      isPortal,
      payload: {
        cancellationReason: reason,
        cancellationNotes: notes.trim() || undefined,
        waiveFee: !isPortal && canWaiveFee ? waiveFee : false,
        feeWaiveReason: waiveFee ? feeWaiveReason.trim() || undefined : undefined,
        hasValidPaymentMethod,
      },
    });
    onCancelled?.(updated);
    onClose?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Cancel ${appointment?.appointmentCode || 'Appointment'}`}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="ghost" onClick={onClose} disabled={cancel.isPending}>
            Keep Appointment
          </Button>
          <Button
            variant="danger"
            icon={XCircle}
            loading={cancel.isPending}
            disabled={!reason}
            onClick={handleSubmit}
          >
            Confirm Cancellation
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <CustomSelector
          label="Cancellation Reason"
          required
          options={
            isPortal
              ? CANCELLATION_REASON_OPTIONS.filter((o) =>
                  ['customer_request', 'other'].includes(o.value),
                )
              : CANCELLATION_REASON_OPTIONS
          }
          value={reason}
          onChange={setReason}
          isSearchable={false}
          isClearable={false}
        />

        {!isPortal && branchFee > 0 && ['customer_request', 'other'].includes(reason) && (
          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)]">
                Late Cancellation Fee (if within cutoff)
              </span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {formatMoney(branchFee, currencyCode)}
              </span>
            </div>

            {canWaiveFee && (
              <div className="flex items-center justify-between pt-2 border-t border-amber-500/20">
                <span>Waive applicable fee</span>
                <Toggle size="sm" checked={waiveFee} onChange={setWaiveFee} />
              </div>
            )}

            {waiveFee ? (
              <Input
                label="Waiver Reason"
                placeholder="e.g. Courtesy waiver"
                value={feeWaiveReason}
                onChange={(e) => setFeeWaiveReason(e.target.value)}
                maxLength={255}
              />
            ) : (
              <div className="flex items-center justify-between pt-2 border-t border-amber-500/20">
                <span>Customer has valid payment method on file</span>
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
          label="Cancellation Notes (Optional)"
          rows={3}
          maxLength={255}
          showCharCount
          placeholder="Optional details about why this appointment is being cancelled..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export default function CancelAppointmentModal({
  isOpen,
  onClose,
  appointment,
  orgId,
  isPortal = false,
  canWaiveFee = false,
  onCancelled,
}) {
  if (!isOpen || !appointment) return null;
  return (
    <CancelAppointmentContent
      key={appointment.id}
      isOpen={isOpen}
      onClose={onClose}
      appointment={appointment}
      orgId={orgId}
      isPortal={isPortal}
      canWaiveFee={canWaiveFee}
      onCancelled={onCancelled}
    />
  );
}
