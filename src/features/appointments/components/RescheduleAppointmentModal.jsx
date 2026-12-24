import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Calendar, Clock } from 'lucide-react';
import Modal from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import DatePicker from '../../../components/shared/DatePicker';
import Textarea from '../../../components/shared/Textarea';
import Toggle from '../../../components/shared/Toggle';
import Skeleton from '../../../components/shared/Skeleton';
import EmptyState from '../../../components/shared/EmptyState';
import { useAppointmentMutations } from '../hooks/useAppointments';
import * as api from '../api/appointmentsApi';
import { extractAppointmentErrMsg } from '../utils/appointmentConstants';

function RescheduleAppointmentContent({
  isOpen,
  onClose,
  appointment,
  orgId,
  isPortal,
  canOverrideCutoff,
  onRescheduled,
}) {
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [newDate, setNewDate] = useState(appointment?.appointmentDate || todayStr);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [overrideCutoff, setOverrideCutoff] = useState(false);
  const [reason, setReason] = useState('');
  const [alternatives, setAlternatives] = useState(null);
  const [useAnyStaff, setUseAnyStaff] = useState(false);

  const { reschedule } = useAppointmentMutations(orgId);

  const servicesPayload = useMemo(
    () =>
      (appointment?.services || [])
        .filter((s) => s.status !== 'skipped')
        .map((s) => ({
          serviceId: s.serviceId,
          staffId: useAnyStaff ? undefined : s.staffId || undefined,
          addons: (s.addons || []).map((a) => ({
            addonId: a.addonId,
            quantity: a.quantity || 1,
          })),
        })),
    [appointment?.services, useAnyStaff],
  );

  const slotsQuery = useQuery({
    queryKey: [
      'appointments',
      'rescheduleSlots',
      orgId || 'no-org',
      appointment?.id,
      newDate,
      useAnyStaff,
      isPortal,
    ],
    queryFn: () => {
      const payload = {
        branchId: appointment.branchId,
        date: newDate,
        channel: isPortal ? 'online_portal' : 'staff_desk',
        excludeAppointmentId: appointment.id,
        services: servicesPayload,
      };
      return isPortal
        ? api.checkPortalAvailableSlots(payload, orgId)
        : api.checkAvailableSlots(payload, orgId);
    },
    enabled: Boolean(isOpen && appointment && newDate),
    retry: false,
  });

  const slotsData = slotsQuery.data;
  const slotErr = slotsQuery.isError
    ? extractAppointmentErrMsg(slotsQuery.error, 'Failed to load available slots')
    : '';

  const handleSubmit = async () => {
    if (!selectedSlot || !appointment) return;
    try {
      const staffOverrides = useAnyStaff
        ? (appointment.services || [])
            .filter((s) => s.status !== 'skipped')
            .map((s, idx) => ({
              lineItemId: s.id,
              staffId: selectedSlot.lineItems?.[idx]?.staffId || s.staffId,
            }))
            .filter((o) => o.staffId)
        : undefined;

      const updated = await reschedule.mutateAsync({
        id: appointment.id,
        isPortal,
        payload: {
          newDate,
          newStartTime: selectedSlot.startTime,
          reason: reason.trim() || undefined,
          overrideCutoff: !isPortal && overrideCutoff,
          staffOverrides,
        },
      });
      onRescheduled?.(updated);
      onClose?.();
    } catch (err) {
      const alts = err?.data?.error?.alternatives || err?.data?.alternatives;
      if (alts) setAlternatives(alts);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Reschedule ${appointment?.appointmentCode || 'Appointment'}`}
      size="large"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="ghost" onClick={onClose} disabled={reschedule.isPending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon={Calendar}
            loading={reschedule.isPending}
            disabled={!selectedSlot || (overrideCutoff && !reason.trim())}
            onClick={handleSubmit}
          >
            Confirm Reschedule
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {appointment && (
          <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[var(--text-muted)]">Current Booking:</span>{' '}
              <strong className="text-[var(--text-primary)]">
                {appointment.appointmentDate} • {appointment.startTimeLocal} –{' '}
                {appointment.endTimeLocal}
              </strong>
            </div>
            <div>
              {(appointment.services || []).map((s) => s.serviceName).join(', ')}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <DatePicker
            label="New Appointment Date"
            value={newDate}
            minDate={todayStr}
            maxYear={new Date().getFullYear() + 2}
            onChange={(_, valStr) => {
              if (valStr) {
                setNewDate(valStr);
                setSelectedSlot(null);
              }
            }}
          />
          <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)]">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Allow alternative staff if original is busy
            </span>
            <Toggle
              size="sm"
              checked={useAnyStaff}
              onChange={(checked) => {
                setUseAnyStaff(checked);
                setSelectedSlot(null);
              }}
            />
          </div>
        </div>

        {slotErr && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
            {slotErr}
          </div>
        )}

        {alternatives && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              <span>Original staff/slot unavailable. Try an alternative option:</span>
            </div>
            {alternatives.anyStaffSlots?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {alternatives.anyStaffSlots.map((alt) => (
                  <button
                    key={alt.startTime}
                    type="button"
                    onClick={() => {
                      setUseAnyStaff(true);
                      setSelectedSlot(alt);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-primary-500/40 text-xs font-semibold text-primary-500 cursor-pointer"
                  >
                    {alt.startTime} – {alt.endTime} ({alt.lineItems?.[0]?.staffName || 'Available staff'})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {slotsQuery.isFetching ? (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : !slotsData?.slots?.length ? (
          <EmptyState
            title="No available slots for original staff"
            description="Try enabling 'Allow alternative staff' above or choosing a different date."
            icon={Clock}
          />
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-[200px] overflow-y-auto pr-1">
            {slotsData.slots.map((slot) => {
              const active = selectedSlot?.startTime === slot.startTime;
              return (
                <button
                  key={slot.startTime}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    active
                      ? 'border-primary-500 bg-primary-500 text-white font-bold'
                      : 'border-[var(--border-color)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-primary-500/60'
                  }`}
                >
                  <div className="text-sm font-bold">{slot.startTime}</div>
                  <div className={`text-[11px] ${active ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                    to {slot.endTime}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {!isPortal && canOverrideCutoff && (
          <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                Override Reschedule Cutoff
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Required if rescheduling inside the branch cutoff window (requires reason below).
              </p>
            </div>
            <Toggle size="sm" checked={overrideCutoff} onChange={setOverrideCutoff} />
          </div>
        )}

        <Textarea
          label={overrideCutoff ? 'Reschedule / Override Reason (Required)' : 'Reason (Optional)'}
          required={overrideCutoff}
          rows={2}
          maxLength={255}
          showCharCount
          placeholder="e.g. Customer requested a later time slot..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export default function RescheduleAppointmentModal({
  isOpen,
  onClose,
  appointment,
  orgId,
  isPortal = false,
  canOverrideCutoff = false,
  onRescheduled,
}) {
  if (!isOpen || !appointment) return null;
  return (
    <RescheduleAppointmentContent
      key={appointment.id}
      isOpen={isOpen}
      onClose={onClose}
      appointment={appointment}
      orgId={orgId}
      isPortal={isPortal}
      canOverrideCutoff={canOverrideCutoff}
      onRescheduled={onRescheduled}
    />
  );
}
