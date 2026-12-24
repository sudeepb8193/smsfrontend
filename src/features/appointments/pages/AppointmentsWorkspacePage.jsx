import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  RefreshCw,
  Settings,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import SearchInput from '../../../components/shared/SearchInput';
import CustomSelector from '../../../components/shared/CustomSelector';
import DatePicker from '../../../components/shared/DatePicker';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import ViewToggle from '../../../components/shared/ViewToggle';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import DataTable from '../../../components/tables/DataTable/DataTable';
import { ResourceActionMenu } from '../../resources/components/ResourceActionMenu';
import { useAuth } from '../../auth/hooks/useAuth';
import { useBranch } from '../../branch/context/BranchContext';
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
import NoShowAppointmentModal from '../components/NoShowAppointmentModal';
import AppointmentPolicyModal from '../components/AppointmentPolicyModal';
import {
  useAppointmentFilterLookups,
  useAppointmentMutations,
  useAppointmentsList,
  useAppointmentsSummary,
} from '../hooks/useAppointments';
import {
  BOOKING_SOURCE_OPTIONS,
  TERMINAL_APPOINTMENT_STATUSES,
  formatDisplayDate,
  formatDurationLabel,
  formatMoney,
} from '../utils/appointmentConstants';

export default function AppointmentsWorkspacePage() {
  const { user } = useAuth();
  const { currentBranch } = useBranch();
  const { can, canAny } = usePermission();

  const orgId = user?.organizationId;
  const activeBranchId = currentBranch?.id || '';

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_appointments_view_mode') || 'list',
  );
  const [activeTab, setActiveTab] = useState('all');
  const [filters, setFilters] = useState({
    search: '',
    staffId: '',
    serviceId: '',
    bookingSource: '',
    date: '',
    page: 1,
    limit: viewMode === 'grid' ? 12 : 15,
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('sms_appointments_view_mode', mode);
    setFilters((p) => ({
      ...p,
      limit: mode === 'grid' ? 12 : 15,
      page: 1,
    }));
  };

  const [wizardOpen, setWizardOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [detailApptId, setDetailApptId] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [noShowTarget, setNoShowTarget] = useState(null);

  const permissions = useMemo(
    () => ({
      canCreate: can('appointments.create'),
      canUpdate: canAny(['appointments.update', 'appointments.edit']),
      canCheckIn: canAny(['appointments.check_in', 'appointments.update', 'appointments.edit']),
      canReschedule: canAny(['appointments.reschedule', 'appointments.edit', 'appointments.update']),
      canCancel: canAny(['appointments.cancel', 'appointments.delete']),
      canNoShow: canAny(['appointments.no_show', 'appointments.edit', 'appointments.update']),
      canWaiveFee: canAny(['appointments.waive_fee', 'appointments.manage', 'appointments.approve']),
      canManage: can('appointments.manage'),
    }),
    [can, canAny],
  );

  const effectiveBranchId = activeBranchId || undefined;
  const { staff, services } = useAppointmentFilterLookups(
    effectiveBranchId,
    orgId,
  );
  const { data: summary } = useAppointmentsSummary(effectiveBranchId, orgId);
  const { checkIn } = useAppointmentMutations(orgId);

  const queryParams = useMemo(() => {
    const p = {
      search: filters.search || undefined,
      branchId: effectiveBranchId,
      staffId: filters.staffId || undefined,
      serviceId: filters.serviceId || undefined,
      bookingSource: filters.bookingSource || undefined,
      date: filters.date || undefined,
      page: filters.page,
      limit: filters.limit,
    };

    if (activeTab === 'today') {
      p.view = 'today';
      p.sortBy = 'startTime';
      p.sortOrder = 'asc';
    } else if (activeTab === 'upcoming') {
      p.view = 'upcoming';
      p.sortBy = 'startTime';
      p.sortOrder = 'asc';
    } else if (activeTab === 'reassignment') {
      p.needsResourceReassignment = true;
    } else if (activeTab !== 'all') {
      p.status = activeTab;
    }

    return p;
  }, [activeTab, filters, effectiveBranchId]);

  const {
    data: listRes,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useAppointmentsList(queryParams, orgId);

  const appointments = listRes?.items || listRes?.data || [];
  const paginationMeta = listRes?.pagination;

  const tabs = [
    { id: 'all', label: 'All Appointments', count: summary?.total },
    { id: 'today', label: "Today's", count: summary?.today },
    { id: 'upcoming', label: 'Upcoming', count: summary?.upcoming },
    { id: 'pending', label: 'Pending', count: summary?.pending },
    { id: 'confirmed', label: 'Confirmed', count: summary?.confirmed },
    { id: 'checked_in', label: 'Checked-In', count: summary?.checked_in },
    { id: 'in_progress', label: 'In Progress', count: summary?.in_progress },
    { id: 'completed', label: 'Completed', count: summary?.completed },
    { id: 'cancelled', label: 'Cancelled', count: summary?.cancelled },
    { id: 'no_show', label: 'No-Show', count: summary?.no_show },
    ...(summary?.needsResourceReassignment > 0
      ? [
          {
            id: 'reassignment',
            label: 'Resource Alerts',
            icon: AlertTriangle,
            count: summary.needsResourceReassignment,
          },
        ]
      : []),
  ];

  const columns = [
    {
      header: 'Booking Ref',
      cell: (row) => (
        <div className="space-y-1">
          <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <span>{row.appointmentCode}</span>
            {row.needsResourceReassignment && (
              <AlertTriangle
                className="w-4 h-4 text-amber-500 shrink-0"
                title="Needs resource reassignment"
              />
            )}
          </div>
          <BookingSourceBadge source={row.bookingSource} />
        </div>
      ),
    },
    {
      header: 'Customer',
      cell: (row) => (
        <div className="min-w-0 max-w-[200px]">
          <p className="font-semibold text-[var(--text-primary)] truncate">
            {row.customer?.fullName || 'Customer'}
          </p>
          <p
            className="text-xs text-[var(--text-muted)] truncate"
            title={row.customer?.phoneNumber || row.customer?.email || row.customer?.customerCode || ''}
          >
            {row.customer?.phoneNumber || row.customer?.email || row.customer?.customerCode}
          </p>
        </div>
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
      header: 'Services & Staff',
      cell: (row) => (
        <div className="space-y-0.5 max-w-[260px]">
          {(row.services || []).slice(0, 2).map((s) => (
            <div key={s.id} className="text-xs truncate">
              <span className="font-medium text-[var(--text-primary)]">{s.serviceName}</span>{' '}
              <span className="text-[var(--text-muted)]">
                ({s.staff?.fullName || 'Unassigned'})
              </span>
            </div>
          ))}
          {(row.services?.length || 0) > 2 && (
            <span className="text-[11px] text-primary-500 font-semibold">
              +{row.services.length - 2} more service(s)
            </span>
          )}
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
      cell: (row) => (
        <div className="space-y-1">
          <AppointmentStatusBadge status={row.status} size="small" />
          {row.isEarlyCheckIn && (
            <div className="text-[10px] font-semibold text-amber-500">Early arrival</div>
          )}
        </div>
      ),
    },
    {
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (row) => {
        const isTerminal = TERMINAL_APPOINTMENT_STATUSES.includes(row.status);
        const canCheckInRow =
          permissions.canCheckIn && ['pending', 'confirmed'].includes(row.status);

        const menuItems = [
          {
            label: 'View Details',
            icon: Eye,
            onClick: () => setDetailApptId(row.id),
          },
          canCheckInRow && {
            label: 'Check In',
            icon: UserCheck,
            onClick: () => checkIn.mutate({ id: row.id, payload: {} }),
          },
          permissions.canReschedule &&
            ['pending', 'confirmed', 'checked_in'].includes(row.status) && {
              label: 'Reschedule',
              icon: RefreshCw,
              onClick: () => setRescheduleTarget(row),
            },
          permissions.canNoShow &&
            ['pending', 'confirmed'].includes(row.status) && {
              label: 'Mark No-Show',
              icon: UserX,
              onClick: () => setNoShowTarget(row),
            },
          permissions.canCancel &&
            !isTerminal && {
              label: 'Cancel Appointment',
              icon: XCircle,
              danger: true,
              onClick: () => setCancelTarget(row),
            },
        ];

        return (
          <div
            className="flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {canCheckInRow && (
              <Button
                size="small"
                variant="primary"
                icon={UserCheck}
                onClick={() => checkIn.mutate({ id: row.id, payload: {} })}
              >
                Check In
              </Button>
            )}
            <ResourceActionMenu items={menuItems} />
          </div>
        );
      },
    },
  ];

  const staffOptions = [
    { value: '', label: 'All Staff' },
    ...staff.map((s) => ({ value: s.id, label: s.fullName })),
  ];
  const serviceOptions = [
    { value: '', label: 'All Services' },
    ...services.map((s) => ({ value: s.id, label: s.name })),
  ];
  const sourceOptions = [
    { value: '', label: 'All Channels' },
    ...BOOKING_SOURCE_OPTIONS,
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointment Management"
        description="Manage multi-service salon bookings, live availability, check-ins, rescheduling, and no-show policies."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {permissions.canManage && (
              <Button
                variant="secondary"
                icon={Settings}
                onClick={() => setPolicyOpen(true)}
              >
                Policies
              </Button>
            )}
            {permissions.canCreate && (
              <Button
                variant="primary"
                icon={Plus}
                onClick={() => setWizardOpen(true)}
              >
                Create Appointment
              </Button>
            )}
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Today&apos;s Appointments
            </span>
            <Calendar className="w-4 h-4 text-primary-500" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)] mt-2">
            {summary?.today ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Upcoming Active
            </span>
            <CalendarClock className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)] mt-2">
            {summary?.upcoming ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Checked-In / In Progress
            </span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)] mt-2">
            {(summary?.checked_in ?? 0) + (summary?.in_progress ?? 0)}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Completed
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)] mt-2">
            {summary?.completed ?? 0}
          </p>
        </Card>
      </div>

      {/* Operational View Tabs */}
      <UnderlineTabs
        showBorder
        tabs={tabs}
        activeTab={activeTab}
        onChange={(nextTab) => {
          setActiveTab(nextTab);
          setFilters((p) => ({ ...p, page: 1 }));
        }}
      />

      {/* Filters Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-2 lg:col-span-4">
            <SearchInput
              placeholder="Search booking code, customer, phone, service..."
              value={filters.search}
              onChange={(val) => setFilters((p) => ({ ...p, search: val, page: 1 }))}
            />
          </div>
          <div className="lg:col-span-2">
            <DatePicker
              placeholder="Filter by date"
              value={filters.date}
              maxYear={new Date().getFullYear() + 2}
              onChange={(_, valStr) =>
                setFilters((p) => ({ ...p, date: valStr || '', page: 1 }))
              }
            />
          </div>
          <div className="lg:col-span-2">
            <CustomSelector
              options={staffOptions}
              value={filters.staffId}
              onChange={(val) =>
                setFilters((p) => ({ ...p, staffId: val || '', page: 1 }))
              }
              placeholder="Staff"
            />
          </div>
          <div className="lg:col-span-2">
            <CustomSelector
              options={serviceOptions}
              value={filters.serviceId}
              onChange={(val) =>
                setFilters((p) => ({ ...p, serviceId: val || '', page: 1 }))
              }
              placeholder="Service"
            />
          </div>
          <div className="lg:col-span-2 flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <CustomSelector
                options={sourceOptions}
                value={filters.bookingSource}
                onChange={(val) =>
                  setFilters((p) => ({ ...p, bookingSource: val || '', page: 1 }))
                }
                placeholder="Source"
              />
            </div>
            {(filters.search ||
              filters.date ||
              filters.staffId ||
              filters.serviceId ||
              filters.bookingSource) && (
              <Button
                variant="secondary"
                size="small"
                onClick={() =>
                  setFilters((p) => ({
                    ...p,
                    search: '',
                    staffId: '',
                    serviceId: '',
                    bookingSource: '',
                    date: '',
                    page: 1,
                  }))
                }
              >
                Clear
              </Button>
            )}
            <ViewToggle value={viewMode} onChange={handleViewModeChange} />
          </div>
        </div>
      </Card>

      {error ? (
        <ErrorMessage
          message={error?.message || 'Failed to load appointments.'}
          onRetry={refetch}
        />
      ) : viewMode === 'grid' ? (
        <AppointmentCardGrid
          appointments={appointments}
          loading={isLoading}
          emptyMessage="No appointments found for the selected filters."
          onCardClick={(row) => setDetailApptId(row.id)}
          renderActions={(row) => {
            const isTerminal = TERMINAL_APPOINTMENT_STATUSES.includes(row.status);
            const canCheckInRow =
              permissions.canCheckIn && ['pending', 'confirmed'].includes(row.status);
            const menuItems = [
              {
                label: 'View Details',
                icon: Eye,
                onClick: () => setDetailApptId(row.id),
              },
              canCheckInRow && {
                label: 'Check In',
                icon: UserCheck,
                onClick: () => checkIn.mutate({ id: row.id, payload: {} }),
              },
              permissions.canReschedule &&
                ['pending', 'confirmed', 'checked_in'].includes(row.status) && {
                  label: 'Reschedule',
                  icon: RefreshCw,
                  onClick: () => setRescheduleTarget(row),
                },
              permissions.canNoShow &&
                ['pending', 'confirmed'].includes(row.status) && {
                  label: 'Mark No-Show',
                  icon: UserX,
                  onClick: () => setNoShowTarget(row),
                },
              permissions.canCancel &&
                !isTerminal && {
                  label: 'Cancel Appointment',
                  icon: XCircle,
                  danger: true,
                  onClick: () => setCancelTarget(row),
                },
            ];
            return (
              <>
                {canCheckInRow && (
                  <Button
                    size="small"
                    variant="primary"
                    icon={UserCheck}
                    onClick={() => checkIn.mutate({ id: row.id, payload: {} })}
                  >
                    Check In
                  </Button>
                )}
                <ResourceActionMenu items={menuItems} />
              </>
            );
          }}
          pagination={
            paginationMeta
              ? {
                  currentPage: paginationMeta.currentPage || filters.page,
                  totalPages: paginationMeta.totalPages || 1,
                  totalItems: paginationMeta.totalRecords || 0,
                  pageSize: filters.limit,
                  onPageChange: (page) => setFilters((p) => ({ ...p, page })),
                  onPageSizeChange: (limit) =>
                    setFilters((p) => ({ ...p, limit, page: 1 })),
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
          emptyMessage="No appointments found for the selected filters."
          onRowClick={(row) => setDetailApptId(row.id)}
          pagination={
            paginationMeta
              ? {
                  currentPage: paginationMeta.currentPage || filters.page,
                  totalPages: paginationMeta.totalPages || 1,
                  totalItems: paginationMeta.totalRecords || 0,
                  pageSize: filters.limit,
                  onPageChange: (page) => setFilters((p) => ({ ...p, page })),
                  onPageSizeChange: (limit) =>
                    setFilters((p) => ({ ...p, limit, page: 1 })),
                }
              : undefined
          }
        />
      )}

      {/* Modals & Drawers */}
      <CreateAppointmentWizardModal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        orgId={orgId}
        defaultBranchId={effectiveBranchId || ''}
        mode="staff"
      />

      <AppointmentDetailsDrawer
        isOpen={Boolean(detailApptId)}
        onClose={() => setDetailApptId(null)}
        appointmentId={detailApptId}
        orgId={orgId}
        permissions={permissions}
        onOpenReschedule={(appt) => setRescheduleTarget(appt)}
        onOpenCancel={(appt) => setCancelTarget(appt)}
        onOpenNoShow={(appt) => setNoShowTarget(appt)}
      />

      <RescheduleAppointmentModal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        appointment={rescheduleTarget}
        orgId={orgId}
        canOverrideCutoff={permissions.canManage || permissions.canReschedule}
      />

      <CancelAppointmentModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        appointment={cancelTarget}
        orgId={orgId}
        canWaiveFee={permissions.canWaiveFee}
      />

      <NoShowAppointmentModal
        isOpen={Boolean(noShowTarget)}
        onClose={() => setNoShowTarget(null)}
        appointment={noShowTarget}
        orgId={orgId}
        canWaiveFee={permissions.canWaiveFee}
      />

      <AppointmentPolicyModal
        isOpen={policyOpen}
        onClose={() => setPolicyOpen(false)}
        branchId={effectiveBranchId || ''}
        orgId={orgId}
      />
    </div>
  );
}
