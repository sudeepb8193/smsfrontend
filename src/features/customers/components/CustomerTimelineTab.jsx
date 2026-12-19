import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Ban,
  CalendarClock,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  FileText,
  GitMerge,
  Lock,
  Package,
  RotateCcw,
  Tag,
  UserPlus,
} from 'lucide-react';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import CustomSelector from '../../../components/shared/CustomSelector';
import DatePicker from '../../../components/shared/DatePicker';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import Skeleton from '../../../components/shared/Skeleton';
import { Modal } from '../../../components/shared/Modal';
import { queryKeys } from '../../../config/queryClient';
import { useBranch } from '../../branch/context/BranchContext';
import {
  getCustomerTimeline,
  getCustomerTimelineEventDetails,
  getPortalCrmTimeline,
  getPortalCrmTimelineDetail,
} from '../api/customersApi';

const CATEGORY_OPTIONS = [
  { value: '', label: 'All Activity Categories' },
  { value: 'packages', label: 'Packages & Redemptions' },
  { value: 'payments', label: 'Payments & Refunds' },
  { value: 'bookings', label: 'Appointments' },
  { value: 'services', label: 'Services' },
  { value: 'notes_tags', label: 'Notes & Tags' },
  { value: 'profile', label: 'Profile Updates' },
];

const PORTAL_CATEGORY_OPTIONS = [
  { value: '', label: 'All Activity Categories' },
  { value: 'packages', label: 'Packages & Redemptions' },
  { value: 'payments', label: 'Payments & Refunds' },
  { value: 'bookings', label: 'Appointments' },
  { value: 'services', label: 'Services' },
];

function eventIcon(eventType) {
  switch (eventType) {
    case 'package_purchased':
    case 'package_redeemed':
      return Package;
    case 'package_cancelled':
      return Ban;
    case 'package_redemption_reversed':
      return RotateCcw;
    case 'refund_issued':
    case 'payment_received':
    case 'invoice_generated':
      return CreditCard;
    case 'note_added':
      return FileText;
    case 'tag_added':
      return Tag;
    case 'profile_merged':
      return GitMerge;
    case 'lead_converted':
      return UserPlus;
    case 'lead_followup':
      return CalendarClock;
    default:
      return Clock;
  }
}

function formatMoney(amount, currencyCode = 'INR', decimals = 2) {
  if (amount === null || amount === undefined) return null;
  const num = Number(amount);
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode || 'INR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
  } catch {
    return `${currencyCode || 'INR'} ${num.toFixed(decimals)}`;
  }
}

export function CustomerTimelineTab({
  mode = 'staff',
  customerId,
  orgId,
}) {
  const isPortal = mode === 'portal';
  const { currentBranch } = useBranch();
  const activeBranchId = !isPortal ? currentBranch?.id || '' : '';

  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [extraState, setExtraState] = useState({
    filterKey: '',
    items: [],
    nextCursor: null,
    hasMore: null,
  });
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailData, setDetailData] = useState(null);

  const queryParams = {
    category: category || undefined,
    branchId: activeBranchId || undefined,
    startDate: startDate ? `${startDate}T00:00:00.000Z` : undefined,
    endDate: endDate ? `${endDate}T23:59:59.999Z` : undefined,
    limit: 20,
  };
  const currentFilterKey = JSON.stringify({ isPortal, customerId, orgId, ...queryParams });

  const firstPageQuery = useQuery({
    queryKey: isPortal
      ? queryKeys.customers.portalTimeline(orgId, queryParams)
      : queryKeys.customers.timeline(orgId, customerId, queryParams),
    queryFn: () =>
      isPortal
        ? getPortalCrmTimeline(queryParams)
        : getCustomerTimeline(customerId, queryParams, orgId),
    enabled: Boolean(isPortal || (customerId && orgId)),
  });

  const baseItems = firstPageQuery.data?.items || [];
  const activeExtra = extraState.filterKey === currentFilterKey ? extraState : null;
  const items = activeExtra ? [...baseItems, ...activeExtra.items] : baseItems;
  const nextCursor = activeExtra
    ? activeExtra.nextCursor
    : firstPageQuery.data?.nextCursor || null;
  const hasMore = activeExtra
    ? Boolean(activeExtra.hasMore)
    : Boolean(firstPageQuery.data?.hasMore);
  const summaryCounts = !isPortal ? firstPageQuery.data?.summaryCounts || {} : {};

  const handleLoadOlder = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const nextParams = { ...queryParams, cursor: nextCursor };
      const res = isPortal
        ? await getPortalCrmTimeline(nextParams)
        : await getCustomerTimeline(customerId, nextParams, orgId);
      setExtraState((prev) => ({
        filterKey: currentFilterKey,
        items: [
          ...(prev.filterKey === currentFilterKey ? prev.items : []),
          ...(res?.items || []),
        ],
        nextCursor: res?.nextCursor || null,
        hasMore: Boolean(res?.hasMore),
      }));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleOpenDetails = async (eventItem) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setDetailError('');
    setDetailData(null);
    try {
      const res = isPortal
        ? await getPortalCrmTimelineDetail(eventItem.id)
        : await getCustomerTimelineEventDetails(customerId, eventItem.id, orgId);
      setDetailData(res);
    } catch (err) {
      setDetailError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'You are not authorized to view source record details for this event.',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const resetFilters = () => {
    setCategory('');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <CustomSelector
              label="Activity Category"
              value={category}
              onChange={(val) => setCategory(val)}
              options={isPortal ? PORTAL_CATEGORY_OPTIONS : CATEGORY_OPTIONS}
            />
            <DatePicker
              label="From Date"
              value={startDate}
              onChange={(val) => setStartDate(val)}
              max={endDate || undefined}
            />
            <DatePicker
              label="To Date"
              value={endDate}
              onChange={(val) => setEndDate(val)}
              min={startDate || undefined}
            />
          </div>
          {(category || startDate || endDate) && (
            <Button type="button" variant="ghost" size="small" onClick={resetFilters}>
              Clear Filters
            </Button>
          )}
        </div>

        {!isPortal && Object.keys(summaryCounts).length > 0 && (
          <div className="mt-4 pt-3 border-t border-[var(--border-color)] flex flex-wrap gap-2">
            {Object.entries(summaryCounts).map(([cat, cnt]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory((prev) => (prev === cat ? '' : cat))}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                  category === cat
                    ? 'bg-primary-500 text-white border-primary-500'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--border-color)] hover:border-primary-500'
                }`}
              >
                {cat.replace('_', ' ')} ({cnt})
              </button>
            ))}
          </div>
        )}
      </Card>

      {firstPageQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : firstPageQuery.isError ? (
        <ErrorMessage
          title="Unable to load activity timeline"
          message={
            firstPageQuery.error?.response?.data?.error?.message ||
            firstPageQuery.error?.message ||
            'Unable to load customer activity timeline.'
          }
          onRetry={() => firstPageQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Clock}
            title="No timeline events recorded"
            description="Packages, redemptions, notes, tags, and profile merges appear here chronologically."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((ev) => {
            const Icon = eventIcon(ev.eventType);
            const formattedAmt = formatMoney(
              ev.eventAmount,
              ev.currencyCode,
              ev.currencyDecimalPlaces === 0 ? 0 : 2,
            );
            const isConfidential = ev.sensitivityTier === 'managers_only';

            return (
              <Card
                key={ev.id}
                className={`p-4 transition ${ev.isVoided ? 'opacity-75 bg-[var(--bg-secondary)]' : ''}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-xl border border-[var(--border-color)] shrink-0 ${
                        ev.isVoided
                          ? 'bg-amber-500/10 text-amber-500'
                          : 'bg-primary-500/10 text-primary-500'
                      }`}
                    >
                      <Icon size={16} />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-semibold text-[var(--text-primary)] ${
                            ev.isVoided ? 'line-through text-[var(--text-muted)]' : ''
                          }`}
                        >
                          {ev.eventSummary}
                        </span>
                        {ev.isVoided && (
                          <Badge variant="warning" size="small">
                            Reversed / Voided
                          </Badge>
                        )}
                        {isConfidential && (
                          <Badge variant="danger" size="small" icon={Lock}>
                            Managers Only
                          </Badge>
                        )}
                        {formattedAmt && (
                          <Badge
                            variant={ev.eventType === 'refund_issued' ? 'warning' : 'success'}
                            size="small"
                          >
                            {ev.eventType === 'refund_issued' ? `Refund ${formattedAmt}` : formattedAmt}
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                        <span>{new Date(ev.occurredAt).toLocaleString()}</span>
                        {ev.branch?.name && <span>• Branch: {ev.branch.name}</span>}
                        {ev.actor?.displayName && <span>• By {ev.actor.displayName}</span>}
                        {ev.isVoided && ev.voidReason && (
                          <span className="text-amber-600 dark:text-amber-400">
                            • Reason: {ev.voidReason}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {ev.canExpand && (
                    <Button
                      type="button"
                      size="small"
                      variant="outline"
                      icon={Eye}
                      onClick={() => handleOpenDetails(ev)}
                    >
                      Details
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                loading={isLoadingMore}
                icon={ChevronRight}
                onClick={handleLoadOlder}
              >
                Load Older Activity
              </Button>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Timeline Event Source Details"
        size="medium"
        footer={
          <Button type="button" variant="secondary" onClick={() => setDetailModalOpen(false)}>
            Close
          </Button>
        }
      >
        {detailLoading ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : detailError ? (
          <ErrorMessage title="Access Restricted" message={detailError} />
        ) : detailData ? (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-1">
              <div className="font-bold text-sm text-[var(--text-primary)]">
                {detailData.event?.eventSummary}
              </div>
              <div className="text-[var(--text-muted)]">
                Occurred: {detailData.event?.occurredAt ? new Date(detailData.event.occurredAt).toLocaleString() : '—'}
              </div>
            </div>

            {detailData.sourceRecord || detailData.sourceDetail ? (
              <div className="p-3.5 rounded-xl border border-[var(--border-color)] space-y-2">
                <p className="font-bold text-[var(--text-primary)] uppercase tracking-wider text-[11px]">
                  Verified Source Record
                </p>
                {Object.entries(detailData.sourceRecord || detailData.sourceDetail).map(([k, v]) => {
                  if (v === null || v === undefined || typeof v === 'object') return null;
                  return (
                    <div key={k} className="flex justify-between gap-3 border-b border-[var(--border-color)]/50 pb-1">
                      <span className="text-[var(--text-muted)]">{k}</span>
                      <span className="font-medium text-[var(--text-primary)] text-right break-all">
                        {String(v)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[var(--text-muted)]">No extra source details available.</p>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
