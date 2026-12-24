import {
  AlertTriangle,
  Calendar,
  Clock,
  MapPin,
  User,
} from 'lucide-react';
import Badge from '../../../components/shared/Badge';
import Card from '../../../components/shared/Card';
import Skeleton from '../../../components/shared/Skeleton';
import EmptyState from '../../../components/shared/EmptyState';
import Pagination from '../../../components/shared/Pagination';
import {
  AppointmentStatusBadge,
  BookingSourceBadge,
} from './AppointmentBadges';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatMoney,
} from '../utils/appointmentConstants';

/**
 * Shared responsive card grid for appointments (reused across Workspace, Staff My Appointments, and Customer Portal).
 */
export default function AppointmentCardGrid({
  appointments = [],
  loading = false,
  emptyMessage = 'No appointments found.',
  emptyDescription = 'Try adjusting your filters or create a new appointment.',
  onCardClick,
  renderActions,
  showCustomer = true,
  pagination,
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, idx) => (
          <Skeleton key={idx} className="h-60 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <Card className="py-12">
        <EmptyState
          icon={Calendar}
          title={emptyMessage}
          description={emptyDescription}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
        {appointments.map((row) => (
          <Card
            key={row.id}
            data-interactive="true"
            onClick={() => onCardClick?.(row)}
            className="!p-4 h-full flex flex-col cursor-pointer hover:border-primary-500/50 transition-all [&_.card-content]:flex-1 [&_.card-content]:flex [&_.card-content]:flex-col [&_.card-content]:justify-between [&_.card-content]:gap-3"
          >
            <div className="space-y-3 min-w-0 flex-1 flex flex-col">
              {/* Top Row: Code + Alert + Status */}
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[var(--border-color)]">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {row.appointmentCode}
                    </span>
                    {row.needsResourceReassignment && (
                      <AlertTriangle
                        className="w-4 h-4 text-amber-500 shrink-0"
                        title="Needs resource reassignment"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <BookingSourceBadge source={row.bookingSource} />
                    {row.isEarlyCheckIn && (
                      <Badge variant="warning" size="small">
                        Early Arrival
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="shrink-0">
                  <AppointmentStatusBadge status={row.status} size="small" />
                </div>
              </div>

              {/* Client, Branch & Time */}
              <div className="space-y-2 text-xs">
                {showCustomer && (
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <User className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                      <span
                        className="font-semibold text-[var(--text-primary)] truncate"
                        title={row.customer?.fullName || 'Customer'}
                      >
                        {row.customer?.fullName || 'Customer'}
                      </span>
                    </div>
                    {(row.customer?.phoneNumber || row.customer?.email) && (
                      <p
                        className="text-[11px] text-[var(--text-muted)] truncate pl-5"
                        title={row.customer.phoneNumber || row.customer.email}
                      >
                        {row.customer.phoneNumber || row.customer.email}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 min-w-0 text-[var(--text-muted)]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate" title={row.branch?.name || ''}>
                    {row.branch?.name || 'Branch'}
                  </span>
                </div>

                <div className="flex items-center gap-2 min-w-0 text-[var(--text-primary)] font-medium">
                  <Clock className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                  <span className="truncate">
                    {formatDisplayDate(row.appointmentDate)} • {row.startTimeLocal} –{' '}
                    {row.endTimeLocal} ({formatDurationLabel(row.totalDurationMinutes)})
                  </span>
                </div>
              </div>

              {/* Services Summary */}
              <div className="p-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-1 text-xs mt-auto min-h-[64px] flex flex-col justify-center">
                {(row.services || []).slice(0, 2).map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 min-w-0">
                    <span className="font-medium text-[var(--text-primary)] truncate">
                      {s.serviceName}
                    </span>
                    <span className="text-[var(--text-muted)] shrink-0 truncate max-w-[115px]">
                      {s.staff?.fullName || 'Unassigned'}
                    </span>
                  </div>
                ))}
                {(row.services?.length || 0) > 2 && (
                  <p className="text-[11px] font-semibold text-primary-500">
                    +{row.services.length - 2} more service(s)
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Row: Total & Actions */}
            <div
              className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-color)] min-h-[42px]"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-sm font-bold text-[var(--text-primary)]">
                {formatMoney(row.totalAmount)}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {renderActions?.(row)}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {pagination && (
        <Pagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.onPageChange}
          onPageSizeChange={pagination.onPageSizeChange}
        />
      )}
    </div>
  );
}
