import { useMemo, useState } from 'react';
import { Calendar, Eye } from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import SearchInput from '../../../components/shared/SearchInput';
import DatePicker from '../../../components/shared/DatePicker';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import ViewToggle from '../../../components/shared/ViewToggle';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import DataTable from '../../../components/tables/DataTable/DataTable';
import Button from '../../../components/shared/Button';
import { useAuth } from '../../auth/hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import {
  AppointmentStatusBadge,
  BookingSourceBadge,
} from '../components/AppointmentBadges';
import AppointmentCardGrid from '../components/AppointmentCardGrid';
import AppointmentDetailsDrawer from '../components/AppointmentDetailsDrawer';
import { useMyAppointments } from '../hooks/useAppointments';
import {
  formatDisplayDate,
  formatDurationLabel,
} from '../utils/appointmentConstants';

export default function MyAppointmentsPage() {
  const { user } = useAuth();
  const { canAny } = usePermission();
  const orgId = user?.organizationId;

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_my_appointments_view_mode') || 'list',
  );
  const [activeTab, setActiveTab] = useState('today');
  const [filters, setFilters] = useState({
    search: '',
    date: '',
    page: 1,
    limit: viewMode === 'grid' ? 12 : 15,
  });
  const [detailId, setDetailId] = useState(null);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('sms_my_appointments_view_mode', mode);
    setFilters((p) => ({
      ...p,
      limit: mode === 'grid' ? 12 : 15,
      page: 1,
    }));
  };

  const permissions = useMemo(
    () => ({
      canUpdate: canAny(['appointments.update', 'appointments.edit']),
      canCheckIn: false,
      canReschedule: false,
      canCancel: false,
      canNoShow: false,
      canWaiveFee: false,
      canManage: false,
    }),
    [canAny],
  );

  const queryParams = {
    search: filters.search || undefined,
    date: filters.date || undefined,
    view: activeTab === 'today' ? 'today' : activeTab === 'upcoming' ? 'upcoming' : 'all',
    page: filters.page,
    limit: filters.limit,
    sortBy: 'startTime',
    sortOrder: activeTab === 'all' ? 'desc' : 'asc',
  };

  const { data: listRes, isLoading, isFetching, error, refetch } = useMyAppointments(
    queryParams,
    orgId,
  );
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
      header: 'Customer',
      cell: (row) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">
            {row.customer?.fullName || 'Customer'}
          </p>
          <p className="text-xs text-[var(--text-muted)]">{row.branch?.name}</p>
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
      header: 'Assigned Services',
      cell: (row) => (
        <div className="space-y-0.5">
          {(row.services || []).map((s) => (
            <div key={s.id} className="text-xs">
              <span className="font-medium text-[var(--text-primary)]">{s.serviceName}</span>{' '}
              <span className="text-[var(--text-muted)]">({s.startTimeLocal}–{s.endTimeLocal})</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <AppointmentStatusBadge status={row.status} size="small" />,
    },
    {
      header: 'Action',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (row) => (
        <Button
          size="small"
          variant="secondary"
          icon={Eye}
          onClick={(e) => {
            e.stopPropagation();
            setDetailId(row.id);
          }}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Appointments"
        description="View your assigned salon bookings and update individual service progress."
        icon={Calendar}
      />

      <UnderlineTabs
        showBorder
        activeTab={activeTab}
        onChange={(t) => {
          setActiveTab(t);
          setFilters((p) => ({ ...p, page: 1 }));
        }}
        tabs={[
          { id: 'today', label: "Today's Schedule" },
          { id: 'upcoming', label: 'Upcoming' },
          { id: 'all', label: 'All Assigned' },
        ]}
      />

      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="flex-1">
            <SearchInput
              placeholder="Search by booking code, customer, or service..."
              value={filters.search}
              onChange={(val) => setFilters((p) => ({ ...p, search: val, page: 1 }))}
            />
          </div>
          <div className="w-full sm:w-56">
            <DatePicker
              placeholder="Filter by date"
              value={filters.date}
              maxYear={new Date().getFullYear() + 2}
              onChange={(_, valStr) =>
                setFilters((p) => ({ ...p, date: valStr || '', page: 1 }))
              }
            />
          </div>
          <ViewToggle value={viewMode} onChange={handleViewModeChange} />
        </div>
      </Card>

      {error ? (
        <ErrorMessage
          message={error?.message || 'Failed to load your assigned appointments.'}
          onRetry={refetch}
        />
      ) : viewMode === 'grid' ? (
        <AppointmentCardGrid
          appointments={appointments}
          loading={isLoading}
          emptyMessage="No appointments assigned to you for this view."
          onCardClick={(row) => setDetailId(row.id)}
          renderActions={(row) => (
            <Button
              size="small"
              variant="secondary"
              icon={Eye}
              onClick={() => setDetailId(row.id)}
            >
              View
            </Button>
          )}
          pagination={
            paginationMeta
              ? {
                  currentPage: paginationMeta.currentPage || filters.page,
                  totalPages: paginationMeta.totalPages || 1,
                  totalItems: paginationMeta.totalRecords || 0,
                  pageSize: filters.limit,
                  onPageChange: (page) => setFilters((p) => ({ ...p, page })),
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
          emptyMessage="No appointments assigned to you for this view."
          onRowClick={(row) => setDetailId(row.id)}
          pagination={
            paginationMeta
              ? {
                  currentPage: paginationMeta.currentPage || filters.page,
                  totalPages: paginationMeta.totalPages || 1,
                  totalItems: paginationMeta.totalRecords || 0,
                  pageSize: filters.limit,
                  onPageChange: (page) => setFilters((p) => ({ ...p, page })),
                }
              : undefined
          }
        />
      )}

      <AppointmentDetailsDrawer
        isOpen={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        appointmentId={detailId}
        orgId={orgId}
        permissions={permissions}
      />
    </div>
  );
}
