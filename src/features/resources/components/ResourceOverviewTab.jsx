import Card from '../../../components/shared/Card';
import Badge from '../../../components/shared/Badge';
import Button from '../../../components/shared/Button';
import Skeleton from '../../../components/shared/Skeleton';
import { renderResourceIcon } from '../../../components/shared/IconPicker';
import {
  Armchair,
  CheckCircle2,
  Wrench,
  ShieldAlert,
  Layers,
  Plus,
  CopyPlus,
  CalendarOff,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';
import {
  BLOCK_REASON_META,
  MAINTENANCE_STATUS_META,
  formatDateNice,
  formatTime12,
} from '../utils/resourceHelpers';

export default function ResourceOverviewTab({
  overview,
  loading = false,
  isError = false,
  onRetry,
  onNavigateTab,
  onOpenCreateResource,
  onOpenBulkCreate,
  onOpenCreateBlock,
  onOpenCreateMaintenance,
  canCreateResource = false,
  canManageMaintenance = false,
}) {
  if (loading && !overview) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, idx) => (
            <Skeleton key={idx} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card>
        <div className="py-8 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
          <div className="text-sm font-bold text-[var(--text-primary)]">
            Unable to load resource overview
          </div>
          {onRetry && (
            <Button variant="outline" size="small" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      </Card>
    );
  }

  const kpis = overview?.kpis || {
    totalResourceTypes: 0,
    activeResourceTypes: 0,
    totalResources: 0,
    activeResources: 0,
    underMaintenanceResources: 0,
    retiredResources: 0,
    blockedTodayCount: 0,
    openMaintenanceCount: 0,
    totalMaintenanceSpend: 0,
  };

  const distribution = overview?.distributionByType || [];
  const maxDist = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <div className="space-y-5">
      {/* Quick Action Bar */}
      {(canCreateResource || canManageMaintenance) && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-primary-500">
              Quick Operations
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Register rooms, chairs, equipment, availability blocks, or maintenance logs.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canCreateResource && (
              <>
                <Button variant="primary" size="small" icon={Plus} onClick={onOpenCreateResource}>
                  Add Resource
                </Button>
                <Button variant="outline" size="small" icon={CopyPlus} onClick={onOpenBulkCreate}>
                  Bulk Add
                </Button>
                <Button variant="secondary" size="small" icon={CalendarOff} onClick={onOpenCreateBlock}>
                  Block Time
                </Button>
              </>
            )}
            {canManageMaintenance && (
              <Button variant="secondary" size="small" icon={Wrench} onClick={onOpenCreateMaintenance}>
                Log Maintenance
              </Button>
            )}
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0">
            <Armchair size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Total Resources
            </div>
            <div className="text-2xl font-black text-[var(--text-primary)]">
              {kpis.totalResources}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Active & Bookable
            </div>
            <div className="text-2xl font-black text-[var(--text-primary)]">
              {kpis.activeResources}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Wrench size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Under Maintenance
            </div>
            <div className="text-2xl font-black text-[var(--text-primary)]">
              {kpis.underMaintenanceResources}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Blocked Today
            </div>
            <div className="text-2xl font-black text-[var(--text-primary)]">
              {kpis.blockedTodayCount}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Resource Types
            </div>
            <div className="text-2xl font-black text-[var(--text-primary)]">
              {kpis.activeResourceTypes}{' '}
              <span className="text-xs font-medium text-[var(--text-muted)]">
                / {kpis.totalResourceTypes} total
              </span>
            </div>
          </div>
        </div>

        {canManageMaintenance && (
          <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0">
              <DollarSign size={20} />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Maintenance Spend
              </div>
              <div className="text-2xl font-black text-[var(--text-primary)]">
                {Number(kpis.totalMaintenanceSpend || 0).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Distribution & Upcoming Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card
          className="lg:col-span-5"
          title="Resources by Type"
          subtitle="Physical inventory breakdown across authorized scope"
          action={
            <Button variant="ghost" size="small" onClick={() => onNavigateTab('instances')}>
              View All
            </Button>
          }
        >
          {distribution.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No physical resources registered yet.
            </div>
          ) : (
            <div className="space-y-3.5">
              {distribution.map((item) => (
                <div key={item.resourceTypeId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      {renderResourceIcon(item.iconKey, item.category, 'w-4 h-4 text-primary-500')}
                      {item.name}
                    </span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">
                      {item.count}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--bg-input)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary-500 transition-all duration-500"
                      style={{ width: `${Math.max(8, Math.round((item.count / maxDist) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          className="lg:col-span-7"
          title="Upcoming Resource Blocks"
          subtitle="Scheduled holds & recurring unavailability"
          action={
            <Button variant="ghost" size="small" onClick={() => onNavigateTab('availability')}>
              Open Calendar
            </Button>
          }
        >
          {!overview?.upcomingBlocks?.length ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No upcoming resource blocks scheduled.
            </div>
          ) : (
            <div className="space-y-2.5">
              {overview.upcomingBlocks.map((b) => {
                const rm = BLOCK_REASON_META[b.reasonCategory] || BLOCK_REASON_META.other;
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs"
                  >
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">
                        {b.resource?.label || 'Resource'}{' '}
                        <span className="font-normal text-[var(--text-muted)]">
                          • {b.resource?.branch?.name}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-secondary)] mt-0.5">
                        {formatDateNice(b.blockDate)} • {formatTime12(b.startTime)} –{' '}
                        {formatTime12(b.endTime)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {b.isOngoing && (
                        <Badge variant="warning" size="small">
                          Ongoing — no end date set.
                        </Badge>
                      )}
                      <Badge variant={rm.variant} size="small">
                        {rm.label}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {canManageMaintenance && (
        <Card
          title="Recent Maintenance Activity"
          subtitle="Latest breakdowns, scheduled servicing, and inspections"
          action={
            <Button variant="ghost" size="small" onClick={() => onNavigateTab('maintenance')}>
              View History
            </Button>
          }
        >
          {!overview?.recentMaintenance?.length ? (
            <div className="py-6 text-center text-xs text-[var(--text-muted)]">
              No maintenance events recorded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {overview.recentMaintenance.map((m) => {
                const sm = MAINTENANCE_STATUS_META[m.status] || MAINTENANCE_STATUS_META.open;
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">
                        {m.resource?.label} — {m.maintenanceType}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5 line-clamp-1">
                        {m.reportedIssue || 'No issue notes'}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-secondary)] mt-1">
                        Started {formatDateNice(m.startDate)}
                      </div>
                    </div>
                    <Badge variant={sm.variant} size="small">
                      {sm.label}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
