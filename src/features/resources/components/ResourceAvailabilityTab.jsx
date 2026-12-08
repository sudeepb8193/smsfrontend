import { useMemo, useState } from 'react';
import DataTable from '../../../components/tables/DataTable/DataTable';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import SearchInput from '../../../components/shared/SearchInput';
import DatePicker from '../../../components/shared/DatePicker';
import CustomSelector from '../../../components/shared/CustomSelector';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import EmptyState from '../../../components/shared/EmptyState';
import Skeleton from '../../../components/shared/Skeleton';
import ResourceActionMenu from './ResourceActionMenu';
import ResourceBlockModal from './modals/ResourceBlockModal';
import {
  useBranchResourcesAvailability,
  useBulkCreateResourceBlocks,
  useCancelResourceBlock,
  useCreateResourceBlock,
  useResourceBlocks,
  useResourcesList,
  useResourceTypes,
  useUpdateResourceBlock,
} from '../hooks/useResources';
import {
  BLOCK_REASON_META,
  BLOCK_REASON_OPTIONS,
  DIAGONAL_HATCH_STYLE,
  formatDateNice,
  formatTime12,
  minutesToTime24,
  timeToMinutes,
} from '../utils/resourceHelpers';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';

export default function ResourceAvailabilityTab({
  organizationId,
  branches = [],
  activeBranchId = '',
  allowBranchSelect = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
  initialPrefill = null,
  onClearInitialPrefill,
}) {
  const [branchId, setBranchId] = useState(activeBranchId || branches[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [typeFilter, setTypeFilter] = useState('all');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [resourceFilter, setResourceFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [modalOpen, setModalOpen] = useState(Boolean(initialPrefill));
  const [editingBlock, setEditingBlock] = useState(null);
  const [blockPrefill, setBlockPrefill] = useState(initialPrefill);
  const [cancelCandidate, setCancelCandidate] = useState(null);

  // Drag-to-select state on the availability grid
  const [dragState, setDragState] = useState(null);

  const effectiveBranchId = allowBranchSelect
    ? branchId || activeBranchId || branches[0]?.id || ''
    : activeBranchId || branches[0]?.id || '';

  const { data: typesData } = useResourceTypes(organizationId, { limit: 100 });
  const resourceTypes = typesData?.items || [];

  const { data: resourcesData } = useResourcesList(
    organizationId,
    effectiveBranchId || undefined,
    { limit: 100 },
  );
  const branchResources = resourcesData?.items || [];

  const {
    data: availabilityData,
    isLoading: availabilityLoading,
    isError: availabilityError,
    refetch: refetchAvailability,
  } = useBranchResourcesAvailability(
    organizationId,
    {
      branchId: effectiveBranchId,
      date: selectedDate,
      resourceTypeId: typeFilter !== 'all' ? typeFilter : undefined,
    },
    Boolean(effectiveBranchId),
  );

  const {
    data: blocksData,
    isLoading: blocksLoading,
    isFetching: blocksFetching,
  } = useResourceBlocks(organizationId, effectiveBranchId || undefined, {
    resourceId: resourceFilter !== 'all' ? resourceFilter : undefined,
    reasonCategory: reasonFilter !== 'all' ? reasonFilter : undefined,
    search,
    page,
    limit,
  });

  const createBlockMutation = useCreateResourceBlock(organizationId);
  const bulkBlockMutation = useBulkCreateResourceBlocks(organizationId);
  const updateBlockMutation = useUpdateResourceBlock(organizationId);
  const cancelBlockMutation = useCancelResourceBlock(organizationId);

  const hours = useMemo(() => {
    const startH = availabilityData?.operatingHours
      ? Math.floor(timeToMinutes(availabilityData.operatingHours.start) / 60)
      : 9;
    const endH = availabilityData?.operatingHours
      ? Math.ceil(timeToMinutes(availabilityData.operatingHours.end) / 60)
      : 21;
    const list = [];
    for (let h = Math.max(0, startH); h < Math.min(24, Math.max(startH + 1, endH)); h++) {
      list.push(h);
    }
    return list;
  }, [availabilityData]);

  const shiftDay = (delta) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + delta));
    setSelectedDate(next.toISOString().slice(0, 10));
  };

  const handleSlotMouseDown = (resource, hour) => {
    if (!canCreate || resource.status === 'retired') return;
    setDragState({
      resourceId: resource.id,
      startHour: hour,
      endHour: hour,
    });
  };

  const handleSlotMouseEnter = (resourceId, hour) => {
    if (!dragState || dragState.resourceId !== resourceId) return;
    setDragState((prev) => ({ ...prev, endHour: hour }));
  };

  const handleSlotMouseUp = () => {
    if (!dragState) return;
    const minH = Math.min(dragState.startHour, dragState.endHour);
    const maxH = Math.max(dragState.startHour, dragState.endHour) + 1;
    setEditingBlock(null);
    setBlockPrefill({
      resourceId: dragState.resourceId,
      branchId: effectiveBranchId,
      blockDate: selectedDate,
      startTime: minutesToTime24(minH * 60),
      endTime: minutesToTime24(Math.min(23 * 60 + 59, maxH * 60)),
    });
    setDragState(null);
    setModalOpen(true);
  };

  const handleSaveBlock = async ({ id, isBulk, dto }) => {
    if (id) {
      await updateBlockMutation.mutateAsync({ id, dto });
    } else if (isBulk) {
      await bulkBlockMutation.mutateAsync(dto);
    } else {
      await createBlockMutation.mutateAsync(dto);
    }
    onClearInitialPrefill?.();
  };

  const handleConfirmCancel = async () => {
    if (!cancelCandidate) return;
    try {
      await cancelBlockMutation.mutateAsync(cancelCandidate.id);
      setCancelCandidate(null);
    } catch {
      setCancelCandidate(null);
    }
  };

  const blocks = blocksData?.items || [];
  const blocksPagination = blocksData?.pagination || {
    currentPage: page,
    pageSize: limit,
    totalRecords: 0,
    totalPages: 1,
  };

  const blockColumns = [
    {
      header: 'Resource',
      accessor: 'resource',
      cell: (row) => (
        <div>
          <div className="font-bold text-[var(--text-primary)]">
            {row.resource?.label || 'Resource'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {row.resource?.resourceType?.name || ''} • {row.branch?.name || ''}
          </div>
        </div>
      ),
    },
    {
      header: 'Date',
      accessor: 'blockDate',
      cell: (row) => (
        <span className="font-mono text-xs text-[var(--text-primary)]">
          {formatDateNice(row.blockDate)}
        </span>
      ),
    },
    {
      header: 'Time Window',
      cell: (row) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {formatTime12(row.startTime)} – {formatTime12(row.endTime)}
        </span>
      ),
    },
    {
      header: 'Reason',
      accessor: 'reasonCategory',
      cell: (row) => {
        const meta = BLOCK_REASON_META[row.reasonCategory] || BLOCK_REASON_META.other;
        return (
          <div className="space-y-1">
            <Badge variant={meta.variant} size="small">
              {meta.label}
            </Badge>
            {row.note && (
              <div className="text-[11px] text-[var(--text-muted)] max-w-xs truncate">
                {row.note}
              </div>
            )}
          </div>
        );
      },
    },
    {
      header: 'Recurrence',
      accessor: 'isRecurring',
      cell: (row) =>
        row.isRecurring ? (
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-500">
              <Repeat size={12} /> Weekly
            </span>
            {row.isOngoing ? (
              <Badge variant="warning" size="small">
                Ongoing — no end date set.
              </Badge>
            ) : (
              <span className="text-[11px] text-[var(--text-muted)]">
                Until {formatDateNice(row.recurrenceEndDate)}
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">One-time</span>
        ),
    },
    {
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (row) => {
        const actionItems = [
          canEdit && {
            label: 'Edit Block',
            icon: Edit2,
            onClick: () => {
              setEditingBlock(row);
              setBlockPrefill(null);
              setModalOpen(true);
            },
          },
          canDelete && {
            label: 'Cancel Block',
            icon: Trash2,
            danger: true,
            onClick: () => setCancelCandidate(row),
          },
        ];

        return (
          <div className="flex items-center justify-end">
            <ResourceActionMenu
              items={actionItems}
              ariaLabel={`Actions for ${row.resource?.label || 'block'}`}
            />
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5" onMouseUp={handleSlotMouseUp}>
      {/* Calendar Header Controls */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {allowBranchSelect && branches.length > 0 && (
            <div className="w-48">
              <CustomSelector
                value={effectiveBranchId}
                onChange={(val) => {
                  setBranchId(val);
                  setResourceFilter('all');
                  setPage(1);
                }}
                options={branches.map((b) => ({ value: b.id, label: b.name }))}
                isSearchable={false}
                isClearable={false}
              />
            </div>
          )}

          <div className="w-44">
            <CustomSelector
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'all', label: 'All Resource Types' },
                ...resourceTypes.map((t) => ({ value: t.id, label: t.name })),
              ]}
              isSearchable={false}
              isClearable={false}
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftDay(-1)}
              className="p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="w-40">
              <DatePicker
                value={selectedDate}
                onChange={(val) => setSelectedDate(String(val))}
              />
            </div>
            <button
              type="button"
              onClick={() => shiftDay(1)}
              className="p-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight size={16} />
            </button>
            <Button
              variant="secondary"
              size="small"
              onClick={() => setSelectedDate(new Date().toISOString().slice(0, 10))}
            >
              Today
            </Button>
          </div>
        </div>

        {canCreate && (
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => {
              setEditingBlock(null);
              setBlockPrefill({
                branchId: effectiveBranchId,
                blockDate: selectedDate,
              });
              setModalOpen(true);
            }}
          >
            Block Resource Time
          </Button>
        )}
      </div>

      {/* Availability Calendar Grid (Module 07 diagonal-hatch visual treatment + drag selection) */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Calendar size={16} className="text-primary-500" />
              Resource Availability Timeline — {formatDateNice(selectedDate)}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {canCreate
                ? 'Drag across empty time cells to block a time window, or click a hatched block to edit.'
                : 'Read-only resource availability and scheduled block windows.'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded border border-emerald-500/40 bg-emerald-500/10" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3.5 h-3.5 rounded border border-rose-500/40"
                style={DIAGONAL_HATCH_STYLE}
              />
              Blocked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded border border-amber-500/40 bg-amber-500/15" />
              Maintenance / Closed
            </span>
          </div>
        </div>

        {availabilityData?.holidayName && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2">
            <AlertTriangle size={15} />
            Branch Holiday: <strong>{availabilityData.holidayName}</strong> — branch is closed.
          </div>
        )}

        {availabilityLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : availabilityError ? (
          <div className="py-8 text-center space-y-2">
            <div className="text-xs text-rose-500 font-semibold">
              Failed to load availability timeline.
            </div>
            <Button variant="outline" size="small" onClick={() => refetchAvailability()}>
              Retry
            </Button>
          </div>
        ) : !availabilityData?.resources?.length ? (
          <EmptyState
            title="No resources in this branch"
            description="Add physical resources to this branch to view availability and create blocks."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full border-collapse text-xs min-w-[780px] select-none">
              <thead>
                <tr className="bg-[var(--bg-input)] border-b border-[var(--border-color)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 px-3 text-left w-48 sticky left-0 bg-[var(--bg-input)] z-10">
                    Resource
                  </th>
                  {hours.map((h) => (
                    <th key={h} className="py-2.5 px-1 text-center font-mono">
                      {formatTime12(`${String(h).padStart(2, '0')}:00`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {availabilityData.resources.map((res) => {
                  const isUnavailableStatus = res.status !== 'active';
                  return (
                    <tr key={res.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3 sticky left-0 bg-[var(--bg-card)] z-10 border-r border-[var(--border-color)]">
                        <div className="font-bold text-[var(--text-primary)]">{res.label}</div>
                        <div className="text-[10px] text-[var(--text-muted)] flex items-center gap-1.5">
                          <span>{res.resourceType?.name}</span>
                          {res.status !== 'active' && (
                            <Badge
                              variant={res.status === 'under_maintenance' ? 'warning' : 'danger'}
                              size="small"
                            >
                              {res.status === 'under_maintenance' ? 'Maint.' : 'Retired'}
                            </Badge>
                          )}
                        </div>
                      </td>

                      {hours.map((h) => {
                        const cellStart = h * 60;
                        const cellEnd = (h + 1) * 60;
                        const matchingBlock = res.blockedWindows?.find((bw) => {
                          const bStart = timeToMinutes(bw.start);
                          const bEnd = timeToMinutes(bw.end);
                          return cellStart < bEnd && cellEnd > bStart;
                        });

                        const isDraggingHere =
                          dragState &&
                          dragState.resourceId === res.id &&
                          h >= Math.min(dragState.startHour, dragState.endHour) &&
                          h <= Math.max(dragState.startHour, dragState.endHour);

                        if (matchingBlock) {
                          return (
                            <td
                              key={h}
                              onClick={() => {
                                if (!canEdit) return;
                                setEditingBlock({
                                  id: matchingBlock.id,
                                  resourceId: res.id,
                                  branchId: effectiveBranchId,
                                  blockDate: selectedDate,
                                  startTime: matchingBlock.start,
                                  endTime: matchingBlock.end,
                                  reasonCategory: matchingBlock.reasonCategory,
                                  note: matchingBlock.note,
                                  isRecurring: matchingBlock.isRecurring,
                                });
                                setModalOpen(true);
                              }}
                              title={`${matchingBlock.reasonCategory}${
                                matchingBlock.note ? `: ${matchingBlock.note}` : ''
                              } (${matchingBlock.start}–${matchingBlock.end})`}
                              style={DIAGONAL_HATCH_STYLE}
                              className={`p-1 border-l border-[var(--border-color)] text-center ${
                                canEdit ? 'cursor-pointer hover:opacity-80' : ''
                              }`}
                            >
                              <span className="text-[9px] font-bold text-rose-600 dark:text-rose-300 uppercase">
                                Blocked
                              </span>
                            </td>
                          );
                        }

                        if (!availabilityData.isOpen || isUnavailableStatus) {
                          return (
                            <td
                              key={h}
                              className="p-1 border-l border-[var(--border-color)] bg-amber-500/10 text-center text-[9px] text-amber-600 dark:text-amber-400"
                            >
                              —
                            </td>
                          );
                        }

                        return (
                          <td
                            key={h}
                            onMouseDown={() => handleSlotMouseDown(res, h)}
                            onMouseEnter={() => handleSlotMouseEnter(res.id, h)}
                            className={`p-1 border-l border-[var(--border-color)] transition-colors ${
                              isDraggingHere
                                ? 'bg-primary-500/30 border-primary-500'
                                : canCreate
                                ? 'bg-emerald-500/[0.04] hover:bg-primary-500/15 cursor-crosshair'
                                : 'bg-emerald-500/[0.04]'
                            }`}
                          />
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Existing Blocks Management Table */}
      <div className="space-y-3">
        <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-56">
              <SearchInput
                value={search}
                onChange={(val) => {
                  setSearch(val);
                  setPage(1);
                }}
                onClear={() => {
                  setSearch('');
                  setPage(1);
                }}
                placeholder="Search blocks..."
              />
            </div>

            <div className="w-44">
              <CustomSelector
                value={resourceFilter}
                onChange={(val) => {
                  setResourceFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Resources' },
                  ...branchResources.map((r) => ({ value: r.id, label: r.label })),
                ]}
                isSearchable={false}
                isClearable={false}
              />
            </div>

            <div className="w-44">
              <CustomSelector
                value={reasonFilter}
                onChange={(val) => {
                  setReasonFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Reasons' },
                  ...BLOCK_REASON_OPTIONS,
                ]}
                isSearchable={false}
                isClearable={false}
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={blockColumns}
          data={blocks}
          loading={blocksLoading}
          isFetching={blocksFetching}
          emptyMessage="No resource blocks scheduled"
          pagination={{
            currentPage: blocksPagination.currentPage || page,
            totalPages: blocksPagination.totalPages || 1,
            totalItems: blocksPagination.totalRecords ?? blocks.length,
            pageSize: blocksPagination.pageSize || limit,
            onPageChange: setPage,
            onPageSizeChange: (newSize) => {
              setLimit(newSize);
              setPage(1);
            },
          }}
        />
      </div>

      <ResourceBlockModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingBlock(null);
          setBlockPrefill(null);
          onClearInitialPrefill?.();
        }}
        onSubmit={handleSaveBlock}
        initialData={editingBlock}
        prefill={blockPrefill}
        resources={branchResources}
        branches={branches}
        currentBranchId={effectiveBranchId}
        allowBranchSelect={allowBranchSelect}
        loading={
          createBlockMutation.isPending ||
          bulkBlockMutation.isPending ||
          updateBlockMutation.isPending
        }
      />

      <ConfirmDialog
        isOpen={Boolean(cancelCandidate)}
        onCancel={() => setCancelCandidate(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel Resource Block"
        message={`Cancel block on "${cancelCandidate?.resource?.label}" for ${formatDateNice(
          cancelCandidate?.blockDate,
        )}? This resource will become bookable again during that window.`}
        confirmText="Cancel Block"
        variant="danger"
        loading={cancelBlockMutation.isPending}
      />
    </div>
  );
}
