import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import SearchInput from '../../../components/shared/SearchInput';
import DataTable from '../../../components/tables/DataTable/DataTable';
import Skeleton from '../../../components/shared/Skeleton';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import { Modal } from '../../../components/shared/Modal';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import { useAuth } from '../../auth/hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import { useOrganisation } from '../../organisation/context/OrganisationContext';
import {
  useCrmMutations,
  useCrmSegmentDetail,
  useCrmSegmentMembers,
  useCustomersList,
} from '../hooks/useCustomers';

export default function SegmentDetailPage() {
  const { segmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { can, isSuperAdmin } = usePermission();
  const { selectedOrganisation } = useOrganisation();

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganisation?.id || user?.organizationId
    : user?.organizationId;

  const canRecalc = can('customer_crm.segments_recalculate');
  const canManageMembers = can('customer_crm.segments_members_manage');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [removeTarget, setRemoveTarget] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const segmentQuery = useCrmSegmentDetail(segmentId, effectiveOrgId);
  const membersQuery = useCrmSegmentMembers(
    segmentId,
    { search: debouncedSearch, page, limit },
    effectiveOrgId,
  );
  const pickerCustomersQuery = useCustomersList(
    { search: pickerSearch.trim(), status: 'active', page: 1, limit: 50 },
    addModalOpen ? effectiveOrgId : null,
  );
  const mutations = useCrmMutations(effectiveOrgId);

  if (segmentQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (segmentQuery.isError) {
    return (
      <ErrorMessage
        title="Unable to load customer segment"
        message={
          segmentQuery.error?.response?.data?.error?.message ||
          segmentQuery.error?.message ||
          'Segment not found'
        }
        onRetry={() => segmentQuery.refetch()}
      />
    );
  }

  const seg = segmentQuery.data;
  if (!seg) return null;

  const isDynamic = seg.segmentType === 'dynamic_rule';
  const members = membersQuery.data?.items || [];
  const pagination = membersQuery.data?.pagination || {
    currentPage: page,
    totalPages: 1,
    totalRecords: members.length,
    limit,
  };

  const pickerCandidates = pickerCustomersQuery.data?.items || [];

  const toggleCandidate = (custId) => {
    setSelectedIds((prev) =>
      prev.includes(custId)
        ? prev.filter((id) => id !== custId)
        : prev.length >= 200
          ? prev
          : [...prev, custId],
    );
  };

  const handleBulkAddSubmit = async () => {
    if (selectedIds.length === 0) return;
    await mutations.addSegmentMembers.mutateAsync({
      segmentId: seg.id,
      customerIds: selectedIds,
    });
    setAddModalOpen(false);
    setSelectedIds([]);
  };

  const columns = [
    {
      header: 'Customer',
      id: 'customer',
      cell: (row) => (
        <div>
          <div className="font-bold text-sm text-[var(--text-primary)]">
            {row.customer?.fullName}
          </div>
          <div className="text-[11px] font-mono text-[var(--text-muted)]">
            {row.customer?.customerCode} • {row.customer?.email || row.customer?.phone || 'No contact'}
          </div>
        </div>
      ),
    },
    {
      header: 'Branch',
      id: 'branch',
      cell: (row) => (
        <span className="text-xs text-[var(--text-primary)]">
          {row.customer?.registeredBranch?.name || 'Organization Wide'}
        </span>
      ),
    },
    {
      header: 'Marketing Consent',
      id: 'consent',
      cell: (row) => (
        <Badge variant={row.customer?.marketingOptIn ? 'success' : 'warning'} size="small">
          {row.customer?.marketingOptIn ? 'Opted In' : 'Opted Out'}
        </Badge>
      ),
    },
    {
      header: 'Added',
      accessor: 'addedAt',
      cell: (row) => (
        <span className="text-xs text-[var(--text-muted)]">
          {new Date(row.addedAt).toLocaleDateString()}
        </span>
      ),
    },
    ...(!isDynamic && canManageMembers
      ? [
          {
            header: '',
            id: 'actions',
            headerClassName: 'text-right w-12',
            className: 'text-right',
            cell: (row) => (
              <div onClick={(e) => e.stopPropagation()}>
                <Button
                  type="button"
                  size="small"
                  variant="ghost"
                  icon={Trash2}
                  onClick={() =>
                    setRemoveTarget({
                      id: row.customer?.id,
                      name: row.customer?.fullName,
                    })
                  }
                />
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="small"
          icon={ArrowLeft}
          onClick={() => navigate('/customers/segments')}
        >
          Back to Segments
        </Button>
      </div>

      <PageHeader
        title={seg.name}
        description={seg.description || 'Customer audience segment membership and consent breakdown.'}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {isDynamic && canRecalc && (
              <Button
                type="button"
                variant="outline"
                icon={RefreshCw}
                loading={mutations.recalculateSegment.isPending}
                onClick={() => mutations.recalculateSegment.mutate(seg.id)}
              >
                Recalculate Now
              </Button>
            )}
            {!isDynamic && canManageMembers && (
              <Button
                type="button"
                icon={UserPlus}
                onClick={() => {
                  setSelectedIds([]);
                  setPickerSearch('');
                  setAddModalOpen(true);
                }}
              >
                Add Customers
              </Button>
            )}
          </div>
        }
      />

      {seg.needsReview && (
        <Card className="border-amber-500/40 bg-amber-500/10 text-xs text-amber-600 dark:text-amber-300 flex items-center gap-2">
          <AlertTriangle size={16} className="shrink-0" />
          <span>
            Rule Review Required: {seg.reviewReason || 'Update outdated rule criteria before next scheduled recalculation.'}
          </span>
        </Card>
      )}

      {isDynamic && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Lock size={14} className="shrink-0 text-primary-500" />
          <span>
            Dynamic segment memberships are read-only and updated automatically during rule recalculation.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4">
          <div className="text-xs text-[var(--text-muted)] flex items-center justify-between">
            <span>Total Audience Size</span>
            <Users size={14} className="text-primary-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{seg.computedSize}</p>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-muted)]">Marketable (Active + Opted In)</div>
          <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{seg.marketableSize}</p>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-muted)]">Last Recalculated</div>
          <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {seg.lastRecalculatedAt
              ? new Date(seg.lastRecalculatedAt).toLocaleString()
              : isDynamic
                ? 'Pending calculation'
                : 'Manual curation'}
          </p>
        </Card>
      </div>

      <Card>
        <SearchInput
          value={searchInput}
          onChange={(val) => setSearchInput(val)}
          placeholder="Search segment members by name, code, phone, or email..."
        />
      </Card>

      <DataTable
        columns={columns}
        data={members}
        loading={membersQuery.isLoading}
        isFetching={membersQuery.isFetching}
        skeletonRows={5}
        emptyMessage="No customers in this segment yet"
        onRowClick={(row) => navigate(`/customers/${row.customer?.id}`)}
        pagination={{
          currentPage: pagination.currentPage || page,
          totalPages: pagination.totalPages || 1,
          totalItems: pagination.totalRecords ?? members.length,
          pageSize: pagination.limit || limit,
          pageSizeOptions: [10, 25, 50, 100],
          onPageChange: setPage,
          onPageSizeChange: (nextSize) => {
            setLimit(nextSize);
            setPage(1);
          },
        }}
      />

      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={`Bulk Add Customers to ${seg.name}`}
        size="medium"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-[var(--text-muted)]">
              {selectedIds.length} selected (max 200)
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                icon={Plus}
                disabled={selectedIds.length === 0}
                loading={mutations.addSegmentMembers.isPending}
                onClick={handleBulkAddSubmit}
              >
                Add Selected ({selectedIds.length})
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-3">
          <SearchInput
            value={pickerSearch}
            onChange={(val) => setPickerSearch(val)}
            placeholder="Search active customers by name or code..."
          />
          <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
            {pickerCandidates.map((c) => {
              const checked = selectedIds.includes(c.id);
              return (
                <label
                  key={c.id}
                  className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition text-xs ${
                    checked
                      ? 'border-primary-500 bg-primary-500/8'
                      : 'border-[var(--border-color)] hover:bg-[var(--bg-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCandidate(c.id)}
                      className="rounded border-[var(--border-color)] text-primary-500 focus:ring-primary-500"
                    />
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">{c.fullName}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {c.customerCode} • {c.email || c.phoneNumber || 'No contact'}
                      </div>
                    </div>
                  </div>
                  <Badge variant={c.marketingOptIn ? 'success' : 'neutral'} size="small">
                    {c.marketingOptIn ? 'Opted In' : 'Opted Out'}
                  </Badge>
                </label>
              );
            })}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={async () => {
          if (!removeTarget) return;
          await mutations.removeSegmentMember.mutateAsync({
            segmentId: seg.id,
            customerId: removeTarget.id,
          });
          setRemoveTarget(null);
        }}
        title="Remove Segment Member"
        message={`Remove "${removeTarget?.name}" from this manual segment?`}
        confirmText="Remove"
        variant="danger"
        loading={mutations.removeSegmentMember.isPending}
      />
    </div>
  );
}
