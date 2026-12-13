import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit2,
  Filter,
  Plus,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import SearchInput from '../../../components/shared/SearchInput';
import CustomSelector from '../../../components/shared/CustomSelector';
import DataTable from '../../../components/tables/DataTable/DataTable';
import { Input } from '../../../components/shared/Input';
import { Textarea } from '../../../components/shared/Textarea';
import { Modal } from '../../../components/shared/Modal';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import { useAuth } from '../../auth/hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import { useOrganisation } from '../../organisation/context/OrganisationContext';
import { useBranch } from '../../branch/context/BranchContext';
import {
  useCrmMutations,
  useCrmSegmentsList,
  useQuarantinedRefunds,
} from '../hooks/useCustomers';

const FIELD_DEFINITIONS = [
  {
    value: 'totalSpendAmount',
    label: 'Net Lifetime Spend',
    kind: 'number',
    operators: [
      { value: 'gte', label: 'is at least (>=)' },
      { value: 'lte', label: 'is at most (<=)' },
      { value: 'gt', label: 'is greater than (>)' },
      { value: 'lt', label: 'is less than (<)' },
      { value: 'eq', label: 'equals (=)' },
    ],
  },
  {
    value: 'totalVisits',
    label: 'Total Visits',
    kind: 'int',
    operators: [
      { value: 'gte', label: 'is at least (>=)' },
      { value: 'lte', label: 'is at most (<=)' },
      { value: 'eq', label: 'equals (=)' },
    ],
  },
  {
    value: 'daysSinceLastVisit',
    label: 'Days Since Last Visit',
    kind: 'int',
    operators: [
      { value: 'gt', label: 'more than (>)' },
      { value: 'gte', label: 'at least (>=)' },
      { value: 'lt', label: 'within last (<)' },
      { value: 'lte', label: 'at most (<=)' },
    ],
  },
  {
    value: 'customerAgeDays',
    label: 'Customer Age (Days)',
    kind: 'int',
    operators: [
      { value: 'lte', label: 'within last (<=)' },
      { value: 'gte', label: 'at least (>=)' },
    ],
  },
  {
    value: 'marketingOptIn',
    label: 'Marketing Consent',
    kind: 'boolean',
    operators: [{ value: 'eq', label: 'is' }],
  },
  {
    value: 'status',
    label: 'Customer Status',
    kind: 'status',
    operators: [{ value: 'eq', label: 'is' }],
  },
  {
    value: 'registeredBranchId',
    label: 'Home Branch',
    kind: 'branch',
    operators: [{ value: 'eq', label: 'is' }],
  },
  {
    value: 'tag',
    label: 'Customer Tag',
    kind: 'string',
    operators: [{ value: 'eq', label: 'matches' }],
  },
  {
    value: 'hasPackagePurchase',
    label: 'Has Package Purchase',
    kind: 'boolean',
    operators: [{ value: 'eq', label: 'is' }],
  },
];

function summarizeAst(ruleCriteria) {
  if (!ruleCriteria || !Array.isArray(ruleCriteria.conditions)) {
    return 'Manual selection';
  }
  const joiner = ruleCriteria.logic === 'OR' ? ' OR ' : ' AND ';
  return ruleCriteria.conditions
    .map((c) => {
      if (c.logic && Array.isArray(c.conditions)) {
        return `(${summarizeAst(c)})`;
      }
      const fieldMeta = FIELD_DEFINITIONS.find((f) => f.value === c.field);
      const label = fieldMeta?.label || c.field;
      const valDisplay = Array.isArray(c.value) ? c.value.join(', ') : String(c.value);
      return `${label} ${c.operator} ${valDisplay}`;
    })
    .join(joiner);
}

function defaultCondition() {
  return { field: 'totalSpendAmount', operator: 'gte', value: '5000' };
}

function extractErrMessage(err, fallback) {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

export default function CustomerSegmentsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { can, isSuperAdmin } = usePermission();
  const { organisations, selectedOrganisation, setSelectedOrganisation } = useOrganisation();
  const { branches } = useBranch();

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganisation?.id || user?.organizationId
    : user?.organizationId;

  const canCreate = can('customer_crm.segments_create');
  const canUpdate = can('customer_crm.segments_update');
  const canDelete = can('customer_crm.segments_delete');
  const canRecalc = can('customer_crm.segments_recalculate');
  const canReconcile = can('customer_crm.metrics_reconcile');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const segmentsQuery = useCrmSegmentsList(
    {
      search: debouncedSearch,
      segmentType: typeFilter,
      status: statusFilter,
      page,
      limit,
    },
    effectiveOrgId,
  );

  const quarantineQuery = useQuarantinedRefunds(
    { reviewStatus: 'pending_review', page: 1, limit: 10 },
    effectiveOrgId,
    Boolean(effectiveOrgId && canReconcile),
  );

  const mutations = useCrmMutations(effectiveOrgId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formType, setFormType] = useState('dynamic_rule');
  const [formStatus, setFormStatus] = useState('active');
  const [astLogic, setAstLogic] = useState('AND');
  const [conditions, setConditions] = useState([defaultCondition()]);
  const [formErrors, setFormErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveAmount, setResolveAmount] = useState('');
  const [resolveNote, setResolveNote] = useState('');
  const [resolveErrors, setResolveErrors] = useState({});

  const items = segmentsQuery.data?.items || [];
  const pagination = segmentsQuery.data?.pagination || {
    currentPage: page,
    totalPages: 1,
    totalRecords: items.length,
    limit,
  };
  const pendingQuarantine = quarantineQuery.data?.items || [];

  const openCreateModal = () => {
    setEditingSegment(null);
    setFormName('');
    setFormDesc('');
    setFormType('dynamic_rule');
    setFormStatus('active');
    setAstLogic('AND');
    setConditions([defaultCondition()]);
    setFormErrors({});
    setServerError('');
    setModalOpen(true);
  };

  const openEditModal = (seg) => {
    setEditingSegment(seg);
    setFormName(seg.name || '');
    setFormDesc(seg.description || '');
    setFormType(seg.segmentType || 'manual');
    setFormStatus(seg.status || 'active');
    if (seg.ruleCriteria && Array.isArray(seg.ruleCriteria.conditions)) {
      setAstLogic(seg.ruleCriteria.logic || 'AND');
      setConditions(
        seg.ruleCriteria.conditions.map((c) => ({
          field: c.field || 'totalSpendAmount',
          operator: c.operator || 'gte',
          value: c.value !== undefined && c.value !== null ? String(c.value) : '',
        })),
      );
    } else {
      setAstLogic('AND');
      setConditions([defaultCondition()]);
    }
    setFormErrors({});
    setServerError('');
    setModalOpen(true);
  };

  const handleSaveSegment = async (e) => {
    e.preventDefault();
    setServerError('');
    const errs = {};
    if (formName.trim().length < 2) {
      errs.name = 'Segment name must be at least 2 characters';
    }
    if (formType === 'dynamic_rule') {
      if (conditions.length === 0 || conditions.length > 20) {
        errs.conditions = 'Dynamic segments require 1 to 20 conditions';
      } else {
        for (let i = 0; i < conditions.length; i++) {
          const c = conditions[i];
          if (c.value === '' || c.value === null || c.value === undefined) {
            errs[`cond_${i}`] = 'Value required';
          }
        }
      }
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const compiledRule =
      formType === 'dynamic_rule'
        ? {
            version: 1,
            logic: astLogic,
            conditions: conditions.map((c) => {
              const meta = FIELD_DEFINITIONS.find((f) => f.value === c.field);
              let typedVal = c.value;
              if (meta?.kind === 'number' || meta?.kind === 'int') {
                typedVal = Number(c.value);
              } else if (meta?.kind === 'boolean') {
                typedVal = c.value === 'true' || c.value === true;
              }
              return {
                field: c.field,
                operator: c.operator,
                value: typedVal,
              };
            }),
          }
        : undefined;

    try {
      if (editingSegment) {
        await mutations.updateSegment.mutateAsync({
          segmentId: editingSegment.id,
          payload: {
            ...(editingSegment.isSystemSegment ? {} : { name: formName.trim() }),
            description: formDesc.trim(),
            status: formStatus,
            ...(formType === 'dynamic_rule' ? { ruleCriteria: compiledRule } : {}),
          },
        });
      } else {
        await mutations.createSegment.mutateAsync({
          name: formName.trim(),
          description: formDesc.trim() || undefined,
          segmentType: formType,
          status: formStatus,
          ...(formType === 'dynamic_rule' ? { ruleCriteria: compiledRule } : {}),
        });
      }
      setModalOpen(false);
    } catch (err) {
      setServerError(extractErrMessage(err, 'Failed to save customer segment.'));
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    const amt = Number(resolveAmount);
    if (resolveAmount === '' || !Number.isFinite(amt) || amt < 0) {
      errs.amount = 'Enter a non-negative refund amount';
    }
    if (resolveNote.trim().length < 5) {
      errs.note = 'Audit note requires at least 5 characters';
    }
    if (Object.keys(errs).length > 0) {
      setResolveErrors(errs);
      return;
    }
    await mutations.resolveQuarantine.mutateAsync({
      quarantineId: resolveTarget.id,
      payload: {
        approvedRefundAmount: amt,
        resolutionNote: resolveNote.trim(),
      },
    });
    setResolveTarget(null);
    setResolveAmount('');
    setResolveNote('');
  };

  const columns = [
    {
      header: 'Segment',
      accessor: 'name',
      cell: (seg) => (
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-sm text-[var(--text-primary)]">{seg.name}</span>
            {seg.isSystemSegment && (
              <Badge variant="neutral" size="small">
                System
              </Badge>
            )}
            {seg.needsReview && (
              <Badge variant="warning" size="small" icon={AlertTriangle}>
                Needs Review
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
            {seg.description || summarizeAst(seg.ruleCriteria)}
          </p>
        </div>
      ),
    },
    {
      header: 'Type',
      accessor: 'segmentType',
      cell: (seg) => (
        <Badge variant={seg.segmentType === 'dynamic_rule' ? 'info' : 'neutral'} size="small">
          {seg.segmentType === 'dynamic_rule' ? 'Dynamic Rules' : 'Manual List'}
        </Badge>
      ),
    },
    {
      header: 'Audience Size',
      id: 'audience',
      cell: (seg) => (
        <div className="text-xs">
          <div className="font-bold text-[var(--text-primary)]">{seg.computedSize} total</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {seg.marketableSize} marketable (opted in)
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (seg) => (
        <Badge variant={seg.status === 'active' ? 'success' : 'neutral'} size="small">
          {seg.status === 'active' ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      id: 'actions',
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (seg) => (
        <div
          className="flex items-center justify-end gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {canRecalc && seg.segmentType === 'dynamic_rule' && (
            <Button
              type="button"
              size="small"
              variant="outline"
              icon={RefreshCw}
              loading={mutations.recalculateSegment.isPending}
              onClick={() => mutations.recalculateSegment.mutate(seg.id)}
              title="Recalculate segment"
            >
              Recalc
            </Button>
          )}
          {canUpdate && (
            <Button
              type="button"
              size="small"
              variant="ghost"
              icon={Edit2}
              onClick={() => openEditModal(seg)}
              title="Edit segment"
            />
          )}
          {canDelete && !seg.isSystemSegment && (
            <Button
              type="button"
              size="small"
              variant="ghost"
              icon={Trash2}
              onClick={() => setDeleteTarget(seg)}
              title="Delete segment"
            />
          )}
        </div>
      ),
    },
  ];

  if (isSuperAdmin && !effectiveOrgId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Customer Segments"
          description="Select a salon organization to manage customer segmentation."
        />
        <Card>
          <div className="max-w-md">
            <CustomSelector
              label="Active Salon Organization"
              placeholder="Choose organization..."
              value=""
              onChange={(orgId) => {
                const org = organisations.find((o) => o.id === orgId);
                if (org) setSelectedOrganisation(org);
              }}
              options={organisations.map((o) => ({ value: o.id, label: o.name }))}
            />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="small"
          icon={ArrowLeft}
          onClick={() => navigate('/customers')}
        >
          Back to Customer Directory
        </Button>
      </div>

      <PageHeader
        title="Customer Segments & Audiences"
        description="Build plain-language dynamic customer segments and curated outreach lists with live consent tracking."
        action={
          canCreate ? (
            <Button type="button" icon={Plus} onClick={openCreateModal}>
              Create Segment
            </Button>
          ) : null
        }
      />

      {pendingQuarantine.length > 0 && canReconcile && (
        <Card className="border-amber-500/40 bg-amber-500/8">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-300 mb-3">
            <ShieldAlert size={16} />
            <span>
              Pending M12 Historical Refund Quarantine ({pendingQuarantine.length})
            </span>
          </div>
          <div className="space-y-2">
            {pendingQuarantine.map((q) => (
              <div
                key={q.id}
                className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-bold text-[var(--text-primary)]">
                    {q.purchase?.customer?.fullName} ({q.purchase?.packageNameSnapshot})
                  </span>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Issue: {q.detectedIssue} • Paid {q.purchase?.pricePaidAmount}
                  </p>
                </div>
                <Button
                  type="button"
                  size="small"
                  variant="outline"
                  icon={CheckCircle2}
                  onClick={() => {
                    setResolveTarget(q);
                    setResolveAmount('0');
                    setResolveNote('');
                    setResolveErrors({});
                  }}
                >
                  Resolve Refund
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Segments</span>
            <Users size={14} className="text-primary-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {pagination.totalRecords ?? items.length}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>System Segments</span>
            <SlidersHorizontal size={14} className="text-teal-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {items.filter((i) => i.isSystemSegment).length}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Dynamic Segments</span>
            <Filter size={14} className="text-primary-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {items.filter((i) => i.segmentType === 'dynamic_rule').length}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Need Review</span>
            <AlertTriangle size={14} className="text-amber-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {items.filter((i) => i.needsReview).length}
          </p>
        </Card>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2">
            <SearchInput
              value={searchInput}
              onChange={(val) => setSearchInput(val)}
              placeholder="Search segments by name or description..."
            />
          </div>
          <CustomSelector
            label="Segment Type"
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Types' },
              { value: 'dynamic_rule', label: 'Dynamic Rules' },
              { value: 'manual', label: 'Manual List' },
            ]}
          />
          <CustomSelector
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>
      </Card>

      {segmentsQuery.isError ? (
        <ErrorMessage
          title="Unable to load customer segments"
          message={extractErrMessage(segmentsQuery.error, 'Failed to fetch segments.')}
          onRetry={() => segmentsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          loading={segmentsQuery.isLoading}
          isFetching={segmentsQuery.isFetching}
          skeletonRows={5}
          emptyMessage="No customer segments configured"
          onRowClick={(row) => navigate(`/customers/segments/${row.id}`)}
          pagination={{
            currentPage: pagination.currentPage || page,
            totalPages: pagination.totalPages || 1,
            totalItems: pagination.totalRecords ?? items.length,
            pageSize: pagination.limit || limit,
            pageSizeOptions: [10, 25, 50],
            onPageChange: setPage,
            onPageSizeChange: (nextSize) => {
              setLimit(nextSize);
              setPage(1);
            },
          }}
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSegment ? `Edit Segment: ${editingSegment.name}` : 'Create Customer Segment'}
        size="large"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="segment-form"
              loading={mutations.createSegment.isPending || mutations.updateSegment.isPending}
            >
              {editingSegment ? 'Save Changes' : 'Create Segment'}
            </Button>
          </div>
        }
      >
        <form id="segment-form" onSubmit={handleSaveSegment} className="space-y-4">
          {serverError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              label="Segment Name"
              required
              disabled={Boolean(editingSegment?.isSystemSegment)}
              maxLength={120}
              showCharCount
              value={formName}
              error={formErrors.name}
              onChange={(e) => {
                setFormName(e.target.value);
                setFormErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="e.g., Festive Package VIPs"
            />
            <CustomSelector
              label="Status"
              value={formStatus}
              isSearchable={false}
              isClearable={false}
              onChange={(val) => setFormStatus(val || 'active')}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </div>

          <Textarea
            label="Description"
            maxLength={255}
            showCharCount
            rows={2}
            value={formDesc}
            onChange={(e) => setFormDesc(e.target.value)}
            placeholder="Describe who belongs in this audience..."
          />

          {!editingSegment && (
            <CustomSelector
              label="Segment Type"
              value={formType}
              isSearchable={false}
              isClearable={false}
              onChange={(val) => {
                setFormType(val || 'dynamic_rule');
                setFormErrors({});
              }}
              options={[
                { value: 'dynamic_rule', label: 'Dynamic Rule-Based (Auto-Calculated)' },
                { value: 'manual', label: 'Manual Curated Customer List' },
              ]}
            />
          )}

          {formType === 'dynamic_rule' && (
            <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Plain-Language Condition Builder
                </div>
                <div className="w-60">
                  <CustomSelector
                    value={astLogic}
                    isSearchable={false}
                    isClearable={false}
                    onChange={(val) => setAstLogic(val || 'AND')}
                    options={[
                      { value: 'AND', label: 'Match ALL conditions (AND)' },
                      { value: 'OR', label: 'Match ANY condition (OR)' },
                    ]}
                  />
                </div>
              </div>

              {formErrors.conditions && (
                <p className="text-xs text-rose-500">{formErrors.conditions}</p>
              )}

              <div className="space-y-2.5">
                {conditions.map((cond, idx) => {
                  const meta =
                    FIELD_DEFINITIONS.find((f) => f.value === cond.field) ||
                    FIELD_DEFINITIONS[0];

                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]"
                    >
                      <div className="md:col-span-4">
                        <CustomSelector
                          value={cond.field}
                          onChange={(nextField) => {
                            const nextMeta =
                              FIELD_DEFINITIONS.find((f) => f.value === nextField) ||
                              FIELD_DEFINITIONS[0];
                            setConditions((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      field: nextField,
                                      operator: nextMeta.operators[0].value,
                                      value:
                                        nextMeta.kind === 'boolean'
                                          ? 'true'
                                          : nextMeta.kind === 'status'
                                            ? 'active'
                                            : '',
                                    }
                                  : row,
                              ),
                            );
                          }}
                          options={FIELD_DEFINITIONS.map((f) => ({
                            value: f.value,
                            label: f.label,
                          }))}
                        />
                      </div>

                      <div className="md:col-span-3">
                        <CustomSelector
                          value={cond.operator}
                          isSearchable={false}
                          onChange={(op) =>
                            setConditions((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, operator: op } : row,
                              ),
                            )
                          }
                          options={meta.operators}
                        />
                      </div>

                      <div className="md:col-span-4">
                        {meta.kind === 'boolean' ? (
                          <CustomSelector
                            value={String(cond.value)}
                            isSearchable={false}
                            onChange={(val) =>
                              setConditions((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, value: val } : row,
                                ),
                              )
                            }
                            options={[
                              { value: 'true', label: 'Yes (True)' },
                              { value: 'false', label: 'No (False)' },
                            ]}
                            error={formErrors[`cond_${idx}`]}
                          />
                        ) : meta.kind === 'status' ? (
                          <CustomSelector
                            value={String(cond.value)}
                            isSearchable={false}
                            onChange={(val) =>
                              setConditions((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, value: val } : row,
                                ),
                              )
                            }
                            options={[
                              { value: 'active', label: 'Active' },
                              { value: 'inactive', label: 'Inactive' },
                              { value: 'blocked', label: 'Blocked' },
                              { value: 'do_not_contact', label: 'Do Not Contact' },
                            ]}
                            error={formErrors[`cond_${idx}`]}
                          />
                        ) : meta.kind === 'branch' ? (
                          <CustomSelector
                            value={String(cond.value)}
                            placeholder="Choose branch..."
                            onChange={(val) =>
                              setConditions((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, value: val } : row,
                                ),
                              )
                            }
                            options={(branches || []).map((b) => ({
                              value: b.id,
                              label: b.name,
                            }))}
                            error={formErrors[`cond_${idx}`]}
                          />
                        ) : (
                          <Input
                            type={meta.kind === 'number' || meta.kind === 'int' ? 'number' : 'text'}
                            min={meta.kind === 'number' || meta.kind === 'int' ? 0 : undefined}
                            maxLength={50}
                            showCharCount={meta.kind === 'string'}
                            value={cond.value}
                            error={formErrors[`cond_${idx}`]}
                            placeholder="Enter value..."
                            onChange={(e) => {
                              const v = e.target.value;
                              setConditions((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, value: v } : row,
                                ),
                              );
                              setFormErrors((p) => ({ ...p, [`cond_${idx}`]: '' }));
                            }}
                          />
                        )}
                      </div>

                      <div className="md:col-span-1 flex justify-end pt-1">
                        {conditions.length > 1 && (
                          <Button
                            type="button"
                            size="small"
                            variant="ghost"
                            icon={Trash2}
                            onClick={() =>
                              setConditions((prev) => prev.filter((_, i) => i !== idx))
                            }
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {conditions.length < 20 && (
                <Button
                  type="button"
                  size="small"
                  variant="outline"
                  icon={Plus}
                  onClick={() => setConditions((prev) => [...prev, defaultCondition()])}
                >
                  Add Condition ({conditions.length}/20)
                </Button>
              )}
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await mutations.deleteSegment.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Custom Segment"
        message={`Soft-delete "${deleteTarget?.name}"? Existing dynamic snapshots will be cleared cleanly while preserving audit history.`}
        confirmText="Delete Segment"
        variant="danger"
        loading={mutations.deleteSegment.isPending}
      />

      <Modal
        isOpen={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        title="Resolve Quarantined M12 Refund"
        size="small"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setResolveTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="resolve-quarantine-form"
              loading={mutations.resolveQuarantine.isPending}
            >
              Confirm Resolution
            </Button>
          </div>
        }
      >
        <form id="resolve-quarantine-form" onSubmit={handleResolveSubmit} className="space-y-4">
          <div className="p-3 rounded-xl bg-[var(--bg-secondary)] text-xs space-y-1">
            <div className="font-bold text-[var(--text-primary)]">
              {resolveTarget?.purchase?.packageNameSnapshot}
            </div>
            <div className="text-[var(--text-muted)]">
              Paid Amount: {resolveTarget?.purchase?.pricePaidAmount}
            </div>
            <div className="text-[var(--text-muted)]">
              Detected Issue: {resolveTarget?.detectedIssue}
            </div>
          </div>

          <Input
            label="Verified Refund Amount"
            type="number"
            min={0}
            step="0.01"
            required
            value={resolveAmount}
            error={resolveErrors.amount}
            onChange={(e) => {
              setResolveAmount(e.target.value);
              setResolveErrors((p) => ({ ...p, amount: '' }));
            }}
          />

          <Textarea
            label="Owner Resolution Note"
            required
            maxLength={500}
            showCharCount
            rows={3}
            value={resolveNote}
            error={resolveErrors.note}
            onChange={(e) => {
              setResolveNote(e.target.value);
              setResolveErrors((p) => ({ ...p, note: '' }));
            }}
            placeholder="Document audit verification source..."
          />
        </form>
      </Modal>
    </div>
  );
}
