import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Eye,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Button from '../../../components/shared/Button';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import ViewToggle from '../../../components/shared/ViewToggle';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import DataTable from '../../../components/tables/DataTable/DataTable';
import { useAuth } from '../../auth/hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import {
  AppointmentStatusBadge,
  BookingSourceBadge,
} from '../components/AppointmentBadges';
import AppointmentCardGrid from '../components/AppointmentCardGrid';
import CreateAppointmentWizardModal from '../components/CreateAppointmentWizardModal';
import AppointmentDetailsDrawer from '../components/AppointmentDetailsDrawer';
import RescheduleAppointmentModal from '../components/RescheduleAppointmentModal';
import CancelAppointmentModal from '../components/CancelAppointmentModal';
import {
  useAppointmentMutations,
  usePortalAppointments,
} from '../hooks/useAppointments';
import {
  TERMINAL_APPOINTMENT_STATUSES,
  formatDisplayDate,
  formatDurationLabel,
  formatMoney,
} from '../utils/appointmentConstants';

export default function PortalAppointmentsPage() {
  const { user } = useAuth();
  const { can, canAny } = usePermission();
  const orgId = user?.organizationId;

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_portal_appointments_view_mode') || 'list',
  );
  const [view, setView] = useState('upcoming');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(viewMode === 'grid' ? 12 : 10);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('sms_portal_appointments_view_mode', mode);
    setLimit(mode === 'grid' ? 12 : 10);
    setPage(1);
  };

  const permissions = useMemo(
    () => ({
      canCreate: can('appointments.create'),
      canReschedule: canAny(['appointments.reschedule', 'appointments.edit']),
      canCancel: canAny(['appointments.cancel', 'appointments.delete']),
    }),
    [can, canAny],
  );

  const { data: listRes, isLoading, isFetching, error, refetch } =
    usePortalAppointments(
      {
        view: view === 'upcoming' ? 'upcoming' : 'all',
        page,
        limit,
        sortBy: 'startTime',
        sortOrder: view === 'upcoming' ? 'asc' : 'desc',
      },
      orgId,
    );

  const { transitionStatus } = useAppointmentMutations(orgId);
  const appointments = listRes?.items || listRes?.data || [];
  const paginationMeta = listRes?.pagination;

  const columns = [
    {
      header: 'Booking Ref',
      cell: (row) => (
        <div className="space-y-1">
          <div className="font-bold text-[var(--text-primary)]">{row.appointmentCode}</div>
          <BookingSourceBadge source={row.bookingSource} />
        </div>
      ),
    },
    {
      header: 'Branch',
      cell: (row) => (
        <span className="font-medium text-[var(--text-primary)]">
          {row.branch?.name || 'Salon Branch'}
        </span>
      ),
    },
    {
      header: 'Date & Time',
      cell: (row) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">
            {formatDisplayDate(row.appointmentDate)}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {row.startTimeLocal} – {row.endTimeLocal} ({formatDurationLabel(row.totalDurationMinutes)})
          </p>
        </div>
      ),
    },
    {
      header: 'Services',
      cell: (row) => (
        <div className="text-xs space-y-0.5">
          {(row.services || []).map((s) => (
            <div key={s.id}>
              {s.serviceName} <span className="text-[var(--text-muted)]">({s.staff?.fullName})</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      header: 'Total',
      cell: (row) => (
        <span className="font-bold text-[var(--text-primary)]">
          {formatMoney(row.totalAmount)}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <AppointmentStatusBadge status={row.status} size="small" />,
    },
    {
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (row) => {
        const isTerminal = TERMINAL_APPOINTMENT_STATUSES.includes(row.status);
        return (
          <div
            className="flex flex-wrap items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {row.status === 'pending' && (
              <Button
                size="small"
                variant="primary"
                icon={CheckCircle2}
                loading={transitionStatus.isPending}
                onClick={() =>
                  transitionStatus.mutate({ id: row.id, isPortalConfirm: true })
                }
              >
                Confirm
              </Button>
            )}
            {permissions.canReschedule &&
              ['pending', 'confirmed'].includes(row.status) && (
                <Button
                  size="small"
                  variant="secondary"
                  icon={RefreshCw}
                  onClick={() => setRescheduleTarget(row)}
                >
                  Reschedule
                </Button>
              )}
            {permissions.canCancel && !isTerminal && (
              <Button
                size="small"
                variant="danger"
                icon={XCircle}
                onClick={() => setCancelTarget(row)}
              >
                Cancel
              </Button>
            )}
            <Button
              size="small"
              variant="secondary"
              icon={Eye}
              onClick={() => setDetailId(row.id)}
            >
              Details
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Appointments"
        description="Book new salon visits online, confirm bookings, reschedule, or manage upcoming appointments."
        action={
          permissions.canCreate && (
            <Button
              variant="primary"
              icon={CalendarPlus}
              onClick={() => setWizardOpen(true)}
            >
              Book Appointment
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <UnderlineTabs
            showBorder
            activeTab={view}
            onChange={(v) => {
              setView(v);
              setPage(1);
            }}
            tabs={[
              { id: 'upcoming', label: 'Upcoming Visits' },
              { id: 'all', label: 'Booking History' },
            ]}
          />
        </div>
        <ViewToggle value={viewMode} onChange={handleViewModeChange} />
      </div>

      {error ? (
        <ErrorMessage
          message={error?.message || 'Unable to load your appointments.'}
          onRetry={refetch}
        />
      ) : viewMode === 'grid' ? (
        <AppointmentCardGrid
          appointments={appointments}
          loading={isLoading}
          showCustomer={false}
          emptyMessage="You have no appointments in this view yet."
          emptyDescription="Book a new salon visit using the Book Appointment button above."
          onCardClick={(row) => setDetailId(row.id)}
          renderActions={(row) => {
            const isTerminal = TERMINAL_APPOINTMENT_STATUSES.includes(row.status);
            return (
              <>
                {row.status === 'pending' && (
                  <Button
                    size="small"
                    variant="primary"
                    icon={CheckCircle2}
                    loading={transitionStatus.isPending}
                    onClick={() =>
                      transitionStatus.mutate({ id: row.id, isPortalConfirm: true })
                    }
                  >
                    Confirm
                  </Button>
                )}
                {permissions.canReschedule &&
                  ['pending', 'confirmed'].includes(row.status) && (
                    <Button
                      size="small"
                      variant="secondary"
                      icon={RefreshCw}
                      onClick={() => setRescheduleTarget(row)}
                    >
                      Reschedule
                    </Button>
                  )}
                {permissions.canCancel && !isTerminal && (
                  <Button
                    size="small"
                    variant="danger"
                    icon={XCircle}
                    onClick={() => setCancelTarget(row)}
                  >
                    Cancel
                  </Button>
                )}
                <Button
                  size="small"
                  variant="secondary"
                  icon={Eye}
                  onClick={() => setDetailId(row.id)}
                >
                  Details
                </Button>
              </>
            );
          }}
          pagination={
            paginationMeta
              ? {
                  currentPage: paginationMeta.currentPage || page,
                  totalPages: paginationMeta.totalPages || 1,
                  totalItems: paginationMeta.totalRecords || 0,
                  pageSize: limit,
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={appointments}
          loading={isLoading}
          isFetching={isFetching}
          emptyMessage="You have no appointments in this view yet."
          onRowClick={(row) => setDetailId(row.id)}
          pagination={
            paginationMeta
              ? {
                  currentPage: paginationMeta.currentPage || page,
                  totalPages: paginationMeta.totalPages || 1,
                  totalItems: paginationMeta.totalRecords || 0,
                  pageSize: limit,
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      )}

      <CreateAppointmentWizardModal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        orgId={orgId}
        mode="portal"
      />

      <AppointmentDetailsDrawer
        isOpen={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        appointmentId={detailId}
        orgId={orgId}
        isPortal
        permissions={permissions}
        onOpenReschedule={(appt) => setRescheduleTarget(appt)}
        onOpenCancel={(appt) => setCancelTarget(appt)}
      />

      <RescheduleAppointmentModal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        appointment={rescheduleTarget}
        orgId={orgId}
        isPortal
      />

      <CancelAppointmentModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        appointment={cancelTarget}
        orgId={orgId}
        isPortal
      />
    </div>
  );
}
