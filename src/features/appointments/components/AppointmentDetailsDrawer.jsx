import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  MapPin,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  User,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import Modal from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import CustomSelector from '../../../components/shared/CustomSelector';
import Input from '../../../components/shared/Input';
import Textarea from '../../../components/shared/Textarea';
import Skeleton from '../../../components/shared/Skeleton';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import {
  AppointmentStatusBadge,
  BookingSourceBadge,
  NoShowRiskBadge,
  ServiceLineStatusBadge,
} from './AppointmentBadges';
import {
  useAppointmentDetail,
  useAppointmentMutations,
  useBookingResources,
  useBookingServices,
  useBookingStaff,
} from '../hooks/useAppointments';
import {
  EDITABLE_APPOINTMENT_STATUSES,
  TERMINAL_APPOINTMENT_STATUSES,
  formatDateTimeStamp,
  formatDisplayDate,
  formatDurationLabel,
  formatMoney,
} from '../utils/appointmentConstants';

function ResourceReassignInline({
  orgId,
  branchId,
  serviceId,
  appointmentId,
  booking,
  onDone,
}) {
  const [selectedResourceId, setSelectedResourceId] = useState('');
  const { data } = useBookingResources(
    { branchId, serviceId },
    orgId,
    Boolean(branchId && serviceId),
  );
  const { reassignResource } = useAppointmentMutations(orgId);

  const options = (data?.resources || [])
    .filter((r) => r.id !== booking.resourceId)
    .map((r) => ({
      value: r.id,
      label: `${r.label} (${r.resourceType?.name || 'Resource'})`,
    }));

  return (
    <div className="mt-2 p-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center gap-2">
      <div className="text-xs text-amber-700 dark:text-amber-300 font-medium flex items-center gap-1.5 shrink-0">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>Resource under maintenance:</span>
      </div>
      <div className="flex-1 min-w-[180px]">
        <CustomSelector
          size="sm"
          options={options}
          value={selectedResourceId}
          onChange={setSelectedResourceId}
          placeholder="Select replacement..."
        />
      </div>
      <Button
        size="small"
        variant="primary"
        loading={reassignResource.isPending}
        disabled={!selectedResourceId}
        onClick={async () => {
          await reassignResource.mutateAsync({
            id: appointmentId,
            bookingId: booking.id,
            payload: { newResourceId: selectedResourceId },
          });
          onDone?.();
        }}
      >
        Reassign
      </Button>
    </div>
  );
}

function AddServiceInlinePanel({ orgId, appointment, onClose }) {
  const [serviceId, setServiceId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [debouncedServiceSearch, setDebouncedServiceSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedServiceSearch(serviceSearch), 250);
    return () => clearTimeout(t);
  }, [serviceSearch]);

  const { data: services = [], isFetching: loadingServices } = useBookingServices(
    {
      branchId: appointment.branchId,
      date: appointment.appointmentDate,
      search: debouncedServiceSearch,
    },
    orgId,
    false,
    Boolean(appointment.branchId),
  );
  const { data: staffList = [] } = useBookingStaff(
    { branchId: appointment.branchId, serviceId },
    orgId,
    false,
    Boolean(appointment.branchId && serviceId),
  );
  const { addServiceLine } = useAppointmentMutations(orgId);

  const serviceOptions = services.map((s) => ({
    value: s.id,
    label: s.name,
    sublabel: `${formatDurationLabel(s.effectiveDurationMinutes ?? s.baseDurationMinutes)} • ${formatMoney(s.effectivePriceAmount ?? s.basePriceAmount)}`,
  }));
  const staffOptions = [
    { value: '', label: 'Any eligible staff' },
    ...staffList.map((s) => ({ value: s.id, label: s.fullName })),
  ];

  return (
    <div className="p-3.5 rounded-xl border border-primary-500/30 bg-primary-500/5 space-y-3 mt-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <CustomSelector
          label="Service to Add"
          options={serviceOptions}
          value={serviceId}
          onChange={(v) => {
            setServiceId(v);
            setStaffId('');
          }}
          onSearchChange={setServiceSearch}
          disableClientFilter
          isLoading={loadingServices}
          placeholder="Select service (latest 5) or search..."
          searchPlaceholder="Search service by name..."
        />
        <CustomSelector
          label="Staff (Optional)"
          options={staffOptions}
          value={staffId}
          onChange={setStaffId}
          isClearable={false}
          disabled={!serviceId}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button size="small" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="small"
          variant="primary"
          disabled={!serviceId}
          loading={addServiceLine.isPending}
          onClick={async () => {
            await addServiceLine.mutateAsync({
              id: appointment.id,
              payload: { serviceId, staffId: staffId || undefined },
            });
            onClose();
          }}
        >
          Add & Recalculate
        </Button>
      </div>
    </div>
  );
}

export default function AppointmentDetailsDrawer({
  isOpen,
  onClose,
  appointmentId,
  orgId,
  isPortal = false,
  permissions = {},
  onOpenReschedule,
  onOpenCancel,
  onOpenNoShow,
}) {
  const [historyTab, setHistoryTab] = useState('status');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [showAddService, setShowAddService] = useState(false);
  const [waiveReason, setWaiveReason] = useState('');
  const [showWaiveInput, setShowWaiveInput] = useState(false);

  const {
    data: appt,
    isLoading,
    error,
    refetch,
  } = useAppointmentDetail(appointmentId, orgId, isPortal);

  const {
    checkIn,
    transitionStatus,
    updateLineStatus,
    removeServiceLine,
    updateNotes,
    waiveFee,
  } = useAppointmentMutations(orgId);

  const isTerminal = appt && TERMINAL_APPOINTMENT_STATUSES.includes(appt.status);
  const isEditable = appt && EDITABLE_APPOINTMENT_STATUSES.includes(appt.status);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={appt ? `Appointment ${appt.appointmentCode}` : 'Appointment Details'}
      size="large"
      footer={
        appt && (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap items-center gap-2">
              {!isPortal &&
                permissions.canCheckIn &&
                ['pending', 'confirmed'].includes(appt.status) && (
                  <Button
                    variant="primary"
                    size="small"
                    icon={UserCheck}
                    loading={checkIn.isPending}
                    onClick={() => checkIn.mutate({ id: appt.id, payload: {} })}
                  >
                    Check In
                  </Button>
                )}

              {isPortal && appt.status === 'pending' && (
                <Button
                  variant="primary"
                  size="small"
                  icon={CheckCircle2}
                  loading={transitionStatus.isPending}
                  onClick={() =>
                    transitionStatus.mutate({ id: appt.id, isPortalConfirm: true })
                  }
                >
                  Confirm Appointment
                </Button>
              )}

              {!isPortal && permissions.canUpdate && appt.status === 'pending' && (
                <Button
                  variant="secondary"
                  size="small"
                  icon={CheckCircle2}
                  loading={transitionStatus.isPending}
                  onClick={() =>
                    transitionStatus.mutate({
                      id: appt.id,
                      payload: { status: 'confirmed' },
                    })
                  }
                >
                  Confirm
                </Button>
              )}

              {!isPortal && permissions.canUpdate && appt.status === 'checked_in' && (
                <Button
                  variant="secondary"
                  size="small"
                  icon={PlayCircle}
                  loading={transitionStatus.isPending}
                  onClick={() =>
                    transitionStatus.mutate({
                      id: appt.id,
                      payload: { status: 'in_progress' },
                    })
                  }
                >
                  Start Visit
                </Button>
              )}

              {!isPortal &&
                permissions.canUpdate &&
                ['checked_in', 'in_progress'].includes(appt.status) && (
                  <Button
                    variant="success"
                    size="small"
                    icon={CheckCircle2}
                    loading={transitionStatus.isPending}
                    onClick={() =>
                      transitionStatus.mutate({
                        id: appt.id,
                        payload: { status: 'completed' },
                      })
                    }
                  >
                    Complete Visit
                  </Button>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {permissions.canReschedule && isEditable && (
                <Button
                  variant="secondary"
                  size="small"
                  icon={RefreshCw}
                  onClick={() => onOpenReschedule?.(appt)}
                >
                  Reschedule
                </Button>
              )}

              {!isPortal &&
                permissions.canNoShow &&
                ['pending', 'confirmed'].includes(appt.status) && (
                  <Button
                    variant="warning"
                    size="small"
                    icon={UserX}
                    onClick={() => onOpenNoShow?.(appt)}
                  >
                    No-Show
                  </Button>
                )}

              {permissions.canCancel && !isTerminal && (
                <Button
                  variant="danger"
                  size="small"
                  icon={XCircle}
                  onClick={() => onOpenCancel?.(appt)}
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorMessage
          message={error?.message || 'Unable to load appointment details.'}
          onRetry={refetch}
        />
      ) : !appt ? null : (
        <div className="space-y-5">
          {/* Header Badges & Alerts */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <AppointmentStatusBadge status={appt.status} />
              <BookingSourceBadge source={appt.bookingSource} size="medium" />
              {appt.isEarlyCheckIn && (
                <Badge variant="warning" size="small">
                  Early Check-In
                </Badge>
              )}
              {!isPortal && <NoShowRiskBadge risk={appt.noShowRisk} size="medium" />}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Created {formatDateTimeStamp(appt.createdAt)}
            </div>
          </div>

          {appt.needsResourceReassignment && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2 font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                One or more reserved resources entered Under Maintenance. Reassign the affected resource below.
              </span>
            </div>
          )}

          {appt.rescheduleLogs?.length > 0 && (
            <div className="p-3 rounded-xl bg-primary-500/10 border border-primary-500/20 text-xs flex items-center justify-between gap-2">
              <span>
                Rescheduled from{' '}
                <strong>
                  {appt.rescheduleLogs[appt.rescheduleLogs.length - 1].previousDate}{' '}
                  {appt.rescheduleLogs[appt.rescheduleLogs.length - 1].previousStartLocal}
                </strong>
                {appt.rescheduleLogs.length > 1
                  ? ` (${appt.rescheduleLogs.length} times)`
                  : ''}
              </span>
              <button
                type="button"
                onClick={() => setHistoryTab('reschedule')}
                className="text-primary-500 font-semibold hover:underline cursor-pointer"
              >
                View history
              </button>
            </div>
          )}

          {/* Core Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] text-xs">
            <div className="min-w-0">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 shrink-0" /> Customer
              </span>
              <p
                className="text-sm font-bold text-[var(--text-primary)] mt-1 truncate"
                title={appt.customer?.fullName || 'Customer'}
              >
                {appt.customer?.fullName || 'Customer'}
              </p>
              {appt.customer?.phoneNumber && (
                <p className="text-[var(--text-muted)] truncate">
                  {appt.customer.phoneNumber}
                </p>
              )}
              {(appt.customer?.email || (!appt.customer?.phoneNumber && appt.customer?.customerCode)) && (
                <p
                  className="text-[var(--text-muted)] truncate"
                  title={appt.customer?.email || appt.customer?.customerCode || ''}
                >
                  {appt.customer?.email || appt.customer?.customerCode}
                </p>
              )}
            </div>
            <div className="min-w-0">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" /> Branch
              </span>
              <p
                className="text-sm font-bold text-[var(--text-primary)] mt-1 truncate"
                title={appt.branch?.name || ''}
              >
                {appt.branch?.name || '—'}
              </p>
              <p className="text-[var(--text-muted)] truncate">
                {appt.branch?.code || '—'}
              </p>
            </div>
            <div className="min-w-0">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 shrink-0" /> Date & Time
              </span>
              <p className="text-sm font-bold text-[var(--text-primary)] mt-1">
                {formatDisplayDate(appt.appointmentDate)}
              </p>
              <p className="text-[var(--text-muted)]">
                {appt.startTimeLocal} – {appt.endTimeLocal} ({formatDurationLabel(appt.totalDurationMinutes)})
              </p>
            </div>
            <div className="min-w-0">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" /> Snapshot Total
              </span>
              <p className="text-sm font-bold text-[var(--text-primary)] mt-1">
                {formatMoney(appt.totalAmount)}
              </p>
              <p className="text-[var(--text-muted)]">
                {appt.services?.length || 0} service(s)
              </p>
            </div>
          </div>

          {/* Service Timeline */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                Service Timeline & Resource Allocation
              </h4>
              {!isPortal && permissions.canUpdate && isEditable && (
                <Button
                  size="small"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => setShowAddService((v) => !v)}
                >
                  Add Service
                </Button>
              )}
            </div>

            {showAddService && (
              <AddServiceInlinePanel
                orgId={orgId}
                appointment={appt}
                onClose={() => setShowAddService(false)}
              />
            )}

            <div className="space-y-2.5">
              {(appt.services || []).map((line) => (
                <div
                  key={line.id}
                  className="p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-primary-500">
                          #{line.sequenceOrder}
                        </span>
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {line.serviceName}
                        </span>
                        <ServiceLineStatusBadge status={line.status} />
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {line.startTimeLocal} – {line.endTimeLocal} ({formatDurationLabel(line.durationMinutesSnapshot)}) •{' '}
                        Staff: <strong>{line.staff?.fullName || 'Unassigned'}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        {formatMoney(line.lineTotalAmount)}
                      </span>
                      {!isPortal &&
                        permissions.canUpdate &&
                        isEditable &&
                        line.status === 'scheduled' &&
                        (appt.services || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              removeServiceLine.mutate({
                                id: appt.id,
                                lineItemId: line.id,
                              })
                            }
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title="Remove service line item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Add-ons */}
                  {line.addons?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {line.addons.map((a) => (
                        <Badge key={a.id} variant="neutral" size="small">
                          + {a.name} ×{a.quantity} ({formatMoney(a.lineTotalAmount)}
                          {a.durationMinutesSnapshot > 0
                            ? `, +${a.durationMinutesSnapshot}m`
                            : ''}
                          )
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Resources */}
                  {line.resourceBookings?.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-1.5">
                        {line.resourceBookings.map((rb) => (
                          <Badge
                            key={rb.id}
                            variant={rb.needsReassignment ? 'danger' : rb.isReleased ? 'neutral' : 'info'}
                            size="small"
                          >
                            Resource: {rb.resourceLabel}
                            {rb.needsReassignment
                              ? ' (Needs Reassignment)'
                              : rb.isReleased
                              ? ' (Released)'
                              : ''}
                          </Badge>
                        ))}
                      </div>
                      {!isPortal &&
                        permissions.canManage &&
                        line.resourceBookings
                          .filter((rb) => rb.needsReassignment && !rb.isReleased)
                          .map((rb) => (
                            <ResourceReassignInline
                              key={rb.id}
                              orgId={orgId}
                              branchId={appt.branchId}
                              serviceId={line.serviceId}
                              appointmentId={appt.id}
                              booking={rb}
                              onDone={refetch}
                            />
                          ))}
                    </div>
                  )}

                  {/* Line-item independent progress controls */}
                  {!isPortal &&
                    permissions.canUpdate &&
                    !isTerminal &&
                    ['scheduled', 'in_progress'].includes(line.status) && (
                      <div className="flex flex-wrap items-center gap-2 pt-2.5 mt-1 border-t border-[var(--border-color)]">
                        {line.status === 'scheduled' && (
                          <Button
                            size="small"
                            variant="secondary"
                            icon={PlayCircle}
                            loading={updateLineStatus.isPending}
                            onClick={() =>
                              updateLineStatus.mutate({
                                id: appt.id,
                                lineItemId: line.id,
                                payload: { status: 'in_progress' },
                              })
                            }
                          >
                            Start Service
                          </Button>
                        )}
                        <Button
                          size="small"
                          variant="outline"
                          icon={CheckCircle2}
                          loading={updateLineStatus.isPending}
                          onClick={() =>
                            updateLineStatus.mutate({
                              id: appt.id,
                              lineItemId: line.id,
                              payload: { status: 'completed' },
                            })
                          }
                        >
                          Mark Completed
                        </Button>
                        {(appt.services || []).filter((l) => l.status !== 'skipped').length > 1 && (
                          <Button
                            size="small"
                            variant="secondary"
                            icon={XCircle}
                            className="hover:!text-rose-400 hover:!border-rose-500/40"
                            loading={updateLineStatus.isPending}
                            onClick={() =>
                              updateLineStatus.mutate({
                                id: appt.id,
                                lineItemId: line.id,
                                payload: { status: 'skipped' },
                              })
                            }
                          >
                            Skip
                          </Button>
                        )}
                      </div>
                    )}
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Appointment Notes
              </span>
              {!isPortal && permissions.canUpdate && !isTerminal && !editingNotes && (
                <button
                  type="button"
                  onClick={() => {
                    setNotesDraft(appt.notes || '');
                    setEditingNotes(true);
                  }}
                  className="text-xs text-primary-500 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
              )}
            </div>
            {editingNotes ? (
              <div className="space-y-2">
                <Textarea
                  rows={2}
                  maxLength={500}
                  showCharCount
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    size="small"
                    variant="ghost"
                    onClick={() => setEditingNotes(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="small"
                    variant="primary"
                    loading={updateNotes.isPending}
                    onClick={async () => {
                      await updateNotes.mutateAsync({
                        id: appt.id,
                        payload: { notes: notesDraft },
                      });
                      setEditingNotes(false);
                    }}
                  >
                    Save Notes
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-primary)]">
                {appt.notes || 'No special notes recorded for this visit.'}
              </p>
            )}
          </div>

          {/* Cancellation / Fee / Waiver Card */}
          {appt.cancellation && (
            <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-500 uppercase tracking-wider">
                  {appt.cancellation.isNoShow ? 'No-Show Record' : 'Cancellation Record'}
                </span>
                <span>{formatDateTimeStamp(appt.cancellation.cancelledAt)}</span>
              </div>
              <p>
                <strong>Reason:</strong>{' '}
                {appt.cancellation.cancellationReason.replace('_', ' ')}
                {appt.cancellation.cancellationNotes
                  ? ` — ${appt.cancellation.cancellationNotes}`
                  : ''}
              </p>
              {appt.cancellation.cancellationFeeAmount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-rose-500/20">
                  <div>
                    <strong>Policy Fee:</strong>{' '}
                    {formatMoney(appt.cancellation.cancellationFeeAmount)}{' '}
                    {appt.cancellation.feeWaived ? (
                      <Badge variant="success" size="small" className="ml-1">
                        Waived by {appt.cancellation.feeWaivedBy?.displayName || 'Staff'}
                        {appt.cancellation.feeWaiveReason
                          ? ` (${appt.cancellation.feeWaiveReason})`
                          : ''}
                      </Badge>
                    ) : appt.cancellation.feeOutstanding ? (
                      <Badge variant="warning" size="small" className="ml-1">
                        Outstanding (Next Invoice)
                      </Badge>
                    ) : (
                      <Badge variant="neutral" size="small" className="ml-1">
                        Applied
                      </Badge>
                    )}
                  </div>

                  {!isPortal &&
                    permissions.canWaiveFee &&
                    !appt.cancellation.feeWaived && (
                      <Button
                        size="small"
                        variant="secondary"
                        onClick={() => setShowWaiveInput((v) => !v)}
                      >
                        Waive Fee
                      </Button>
                    )}
                </div>
              )}

              {showWaiveInput && (
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <Input
                    placeholder="Reason for waiving fee..."
                    value={waiveReason}
                    onChange={(e) => setWaiveReason(e.target.value)}
                  />
                  <Button
                    size="small"
                    variant="primary"
                    disabled={!waiveReason.trim()}
                    loading={waiveFee.isPending}
                    onClick={async () => {
                      await waiveFee.mutateAsync({
                        id: appt.id,
                        payload: { reason: waiveReason.trim() },
                      });
                      setShowWaiveInput(false);
                      setWaiveReason('');
                    }}
                  >
                    Confirm Waiver
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Chronological History Tabs */}
          <div className="space-y-3">
            <UnderlineTabs
              showBorder
              activeTab={historyTab}
              onChange={setHistoryTab}
              tabs={[
                {
                  id: 'status',
                  label: 'Status History',
                  icon: History,
                  count: appt.statusLogs?.length || 0,
                },
                {
                  id: 'reschedule',
                  label: 'Reschedule History',
                  icon: RefreshCw,
                  count: appt.rescheduleLogs?.length || 0,
                },
              ]}
            />

            {historyTab === 'status' && (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {(appt.statusLogs || []).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-2 text-xs p-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)]"
                  >
                    <div>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {log.fromStatus ? `${log.fromStatus.replace('_', ' ')} → ` : ''}
                        {log.toStatus.replace('_', ' ')}
                      </span>
                      {log.note && (
                        <p className="text-[var(--text-muted)] mt-0.5">{log.note}</p>
                      )}
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        By: {log.changedBy?.displayName || 'System'}
                      </p>
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                      {formatDateTimeStamp(log.changedAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {historyTab === 'reschedule' && (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {!(appt.rescheduleLogs?.length > 0) ? (
                  <p className="text-xs text-[var(--text-muted)] py-2">
                    This appointment has not been rescheduled.
                  </p>
                ) : (
                  appt.rescheduleLogs.map((rl) => (
                    <div
                      key={rl.id}
                      className="flex items-start justify-between gap-2 text-xs p-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)]"
                    >
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {rl.previousDate} {rl.previousStartLocal} → {rl.newDate}{' '}
                          {rl.newStartLocal}
                        </span>
                        {rl.cutoffOverridden && (
                          <Badge variant="warning" size="small" className="ml-2">
                            Cutoff Override
                          </Badge>
                        )}
                        {rl.reason && (
                          <p className="text-[var(--text-muted)] mt-0.5">{rl.reason}</p>
                        )}
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          By: {rl.rescheduledBy?.displayName || 'Customer Self-Service'}
                        </p>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                        {formatDateTimeStamp(rl.rescheduledAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
