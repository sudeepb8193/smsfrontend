import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import CustomSelector from '../../../components/shared/CustomSelector';
import { Textarea } from '../../../components/shared/Textarea';
import DatePicker from '../../../components/shared/DatePicker';
import TimePicker from '../../../components/shared/TimePicker';
import { useLeadMutations } from '../hooks/useLeads';
import {
  FOLLOWUP_OUTCOME_OPTIONS,
  FOLLOWUP_TYPE_OPTIONS,
  extractLeadErrMsg,
} from '../utils/leadConstants';

export default function LogFollowUpModal({
  isOpen,
  onClose,
  lead,
  orgId,
  onLogged,
  onConversionRequested,
}) {
  const [followUpType, setFollowUpType] = useState('call');
  const [outcome, setOutcome] = useState('interested');
  const [notes, setNotes] = useState('');
  const [nextDate, setNextDate] = useState('');
  const [nextTime, setNextTime] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const { logFollowUp } = useLeadMutations(orgId);

  useEffect(() => {
    if (!isOpen) return;
    setFollowUpType('call');
    setOutcome('interested');
    setNotes('');
    setNextDate('');
    setNextTime('');
    setErrors({});
    setServerError('');
  }, [isOpen, lead?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};

    if (!followUpType) {
      nextErrors.followUpType = 'Follow-up type is required';
    }
    if (!outcome) {
      nextErrors.outcome = 'Follow-up outcome is required';
    }
    if (notes.length > 500) {
      nextErrors.notes = 'Notes cannot exceed 500 characters';
    }
    if (!nextDate && nextTime) {
      nextErrors.nextDate = 'Select a next follow-up date for the chosen time';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    let nextFollowUpAt = null;
    if (nextDate) {
      const timePart = nextTime || '09:00';
      const combined = new Date(`${nextDate}T${timePart}:00`);
      if (Number.isNaN(combined.getTime())) {
        setErrors({ nextDate: 'Invalid follow-up date or time' });
        return;
      }
      nextFollowUpAt = combined.toISOString();
    }

    try {
      const res = await logFollowUp.mutateAsync({
        id: lead.id,
        payload: {
          followUpType,
          outcome,
          notes: notes.trim() || undefined,
          nextFollowUpAt,
        },
      });
      onLogged?.(res);
      onClose?.();

      if (res?.promptConversion || outcome === 'converted') {
        onConversionRequested?.(lead);
      }
    } catch (err) {
      setServerError(extractLeadErrMsg(err, 'Failed to log follow-up'));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Log Follow-up — ${lead?.fullName || ''}`}
      size="medium"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={logFollowUp.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="log-followup-form"
            variant="primary"
            icon={CalendarClock}
            loading={logFollowUp.isPending}
          >
            Save Follow-up
          </Button>
        </div>
      }
    >
      <form
        id="log-followup-form"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CustomSelector
            label="Follow-up Type"
            required
            isClearable={false}
            isSearchable={false}
            options={FOLLOWUP_TYPE_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
            value={followUpType}
            error={errors.followUpType}
            onChange={(val) => {
              setFollowUpType(val);
              setErrors((p) => ({ ...p, followUpType: undefined }));
            }}
          />

          <CustomSelector
            label="Outcome"
            required
            isClearable={false}
            isSearchable={false}
            options={FOLLOWUP_OUTCOME_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
            value={outcome}
            error={errors.outcome}
            onChange={(val) => {
              setOutcome(val);
              setErrors((p) => ({ ...p, outcome: undefined }));
            }}
          />
        </div>

        {outcome === 'converted' && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <p className="text-[var(--text-primary)]">
              Saving with outcome <strong>Converted</strong> will open the
              customer conversion confirmation dialog next (no customer record
              is created until you confirm).
            </p>
          </div>
        )}

        <Textarea
          label="Notes"
          name="notes"
          rows={3}
          maxLength={500}
          showCharCount
          placeholder="Summary of conversation, objections, or service preferences..."
          value={notes}
          error={errors.notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setErrors((p) => ({ ...p, notes: undefined }));
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <DatePicker
            label="Next Follow-up Date (Optional)"
            value={nextDate}
            onChange={(val) => {
              setNextDate(typeof val === 'string' ? val : String(val || ''));
              setErrors((p) => ({ ...p, nextDate: undefined }));
            }}
            error={errors.nextDate}
            helperText="Past dates are valid for backfilling and will surface as Overdue."
          />
          <TimePicker
            label="Next Follow-up Time (Optional)"
            value={nextTime}
            timeFormat="24h"
            step={30}
            onChange={(val) => setNextTime(val || '')}
            placeholder="09:00"
          />
        </div>
      </form>
    </Modal>
  );
}
