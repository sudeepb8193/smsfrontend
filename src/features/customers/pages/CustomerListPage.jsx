import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Download,
  Edit2,
  Eye,
  GitMerge,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  ShieldAlert,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import SearchInput from '../../../components/shared/SearchInput';
import Badge from '../../../components/shared/Badge';
import Pagination from '../../../components/shared/Pagination';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import Skeleton from '../../../components/shared/Skeleton';
import ViewToggle from '../../../components/shared/ViewToggle';
import DataTable from '../../../components/tables/DataTable/DataTable';
import { Input } from '../../../components/shared/Input';
import CustomSelector from '../../../components/shared/CustomSelector';
import { Modal } from '../../../components/shared/Modal';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import HasPermission from '../../../components/shared/HasPermission';
import ResourceActionMenu from '../../resources/components/ResourceActionMenu';
import { useAuth } from '../../auth/hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import { useBranch } from '../../branch/context/BranchContext';
import { useOrganisation } from '../../organisation/context/OrganisationContext';
import {
  useCustomerMutations,
  useCustomersList,
} from '../hooks/useCustomers';
import { exportCustomersCsv } from '../api/customersApi';
import QuickAddCustomerModal from '../components/QuickAddCustomerModal';
import { toast } from '../../../components/shared/Toast';

const STATUS_BADGE = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'neutral' },
  blocked: { label: 'Blocked', variant: 'danger' },
  do_not_contact: { label: 'Do Not Contact', variant: 'warning' },
};

const SOURCE_LABELS = {
  walk_in: 'Walk-in',
  online_portal: 'Online Portal',
  phone: 'Phone',
  staff_added: 'Staff Added',
  import: 'Imported',
};

function extractErrMessage(err, fallback) {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

export default function CustomerListPage() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { can, isSuperAdmin, isOwner } = usePermission();
  const { branches, currentBranch } = useBranch();
  const { organisations, selectedOrganisation, setSelectedOrganisation } =
    useOrganisation();

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganisation?.id || user?.organizationId
    : user?.organizationId;
  const activeBranchId = currentBranch?.id || '';

  const normRole = String(role || user?.roleSlug || '')
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_customers_view_mode') || 'list',
  );
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [marketingFilter, setMarketingFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() =>
    localStorage.getItem('sms_customers_view_mode') === 'grid' ? 12 : 10,
  );

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [statusModalTarget, setStatusModalTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('active');
  const [statusReason, setStatusReason] = useState('');
  const [statusError, setStatusError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const next = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== next) setPage(1);
        return next;
      });
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch,
      status: statusFilter,
      registrationSource: sourceFilter,
      registeredBranchId: activeBranchId,
      marketingOptIn: marketingFilter,
    }),
    [
      page,
      limit,
      debouncedSearch,
      statusFilter,
      sourceFilter,
      activeBranchId,
      marketingFilter,
    ],
  );

  const customersQuery = useCustomersList(queryParams, effectiveOrgId);

  const items = useMemo(
    () => customersQuery.data?.items || [],
    [customersQuery.data?.items],
  );
  const pagination = customersQuery.data?.pagination || {
    currentPage: page,
    totalPages: 1,
    totalRecords: items.length,
    limit,
  };

  const { updateStatus, remove } = useCustomerMutations(effectiveOrgId);

  const canCreate = can('customers.create');
  const canUpdate = can('customers.update');
  const canManageStatus =
    isOwner ||
    isSuperAdmin ||
    normRole === 'BRANCH_MANAGER' ||
    can('customers.manage_status');
  const canMerge =
    isOwner ||
    isSuperAdmin ||
    normRole === 'BRANCH_MANAGER' ||
    can('customers.merge');
  const canDelete = isOwner || isSuperAdmin;
  const canExport = can('customers.export');

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setPage(1);
    setLimit(mode === 'grid' ? 12 : 10);
    localStorage.setItem('sms_customers_view_mode', mode);
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const blob = await exportCustomersCsv(queryParams, effectiveOrgId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Customer directory exported.');
    } catch {
      toast.error('Failed to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const openStatusModal = (cust) => {
    setStatusModalTarget(cust);
    setNextStatus(cust.status);
    setStatusReason('');
    setStatusError('');
  };

  const handleConfirmStatus = async () => {
    if (!statusModalTarget) return;
    setStatusError('');
    try {
      await updateStatus.mutateAsync({
        id: statusModalTarget.id,
        payload: { status: nextStatus, reason: statusReason.trim() || undefined },
      });
      setStatusModalTarget(null);
    } catch (err) {
      setStatusError(extractErrMessage(err, 'Unable to update status'));
    }
  };

  const statusOptionsForUser = canManageStatus
    ? [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
        { value: 'blocked', label: 'Blocked' },
        { value: 'do_not_contact', label: 'Do Not Contact' },
      ]
    : [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
      ];

  const renderRowActions = (cust) => {
    const restrictedToggleOnly =
      !canManageStatus &&
      (cust.status === 'blocked' || cust.status === 'do_not_contact');

    const actionItems = [
      {
        label: 'View Profile',
        icon: Eye,
        onClick: () => navigate(`/customers/${cust.id}`),
      },
      canUpdate &&
        !restrictedToggleOnly && {
          label: 'Change Status',
          icon: Edit2,
          onClick: () => openStatusModal(cust),
        },
      canMerge && {
        label: 'Merge Duplicate',
        icon: GitMerge,
        onClick: () => navigate(`/customers/merge?survivingId=${cust.id}`),
      },
      canDelete && {
        label: 'Archive Customer',
        icon: Trash2,
        danger: true,
        onClick: () => {
          setDeleteError('');
          setDeleteTarget(cust);
        },
      },
    ];

    return (
      <div
        className="flex items-center justify-end"
        onClick={(e) => e.stopPropagation()}
      >
        <ResourceActionMenu
          items={actionItems}
          ariaLabel={`Actions for ${cust.fullName}`}
        />
      </div>
    );
  };

  const columns = [
    {
      header: 'Customer',
      accessor: 'fullName',
      cell: (cust) => {
        const initials = (cust.fullName || 'CU')
          .split(' ')
          .map((p) => p[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary-500/15 text-primary-500 flex items-center justify-center text-xs font-extrabold shrink-0 overflow-hidden">
              {cust.profilePhotoUrl ? (
                <img
                  src={cust.profilePhotoUrl}
                  alt={cust.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-[var(--text-primary)] truncate flex items-center gap-2">
                <Link
                  to={`/customers/${cust.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="hover:text-primary-500 transition-colors truncate"
                >
                  {cust.fullName}
                </Link>
                {cust.userId && (
                  <Badge variant="success" size="small">
                    Portal
                  </Badge>
                )}
              </div>
              <div className="text-xs font-mono text-[var(--text-muted)]">
                {cust.customerCode}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Contact',
      id: 'contact',
      cell: (cust) => (
        <div className="text-xs space-y-0.5">
          {cust.phoneNumber && (
            <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
              <Phone size={12} className="text-[var(--text-muted)] shrink-0" />
              <span>
                {cust.phoneNormalized ||
                  `${cust.phoneCountryCode || ''} ${cust.phoneNumber}`}
              </span>
            </div>
          )}
          {cust.email && (
            <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <Mail size={12} className="shrink-0" />
              <span className="truncate max-w-[200px]">{cust.email}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Branch & Source',
      id: 'source',
      cell: (cust) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--text-primary)] flex items-center gap-1">
            <Building2 size={12} className="text-[var(--text-muted)] shrink-0" />
            <span>{cust.registeredBranch?.name || 'All Branches'}</span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {SOURCE_LABELS[cust.registrationSource] || cust.registrationSource}{' '}
            • {cust.marketingOptIn ? 'Marketing Opt-In' : 'No Marketing'}
          </div>
        </div>
      ),
    },
    {
      header: 'Tags & Alerts',
      id: 'tags',
      cell: (cust) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {cust.hasAllergyAlert && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500 text-[11px] font-bold">
              <ShieldAlert size={11} /> Allergy
            </span>
          )}
          {(cust.customerTags || []).map((t) => (
            <span
              key={t.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-[var(--border-color)]"
              style={{
                backgroundColor: `${t.tagColor || '#8A4A52'}18`,
                color: t.tagColor || '#8A4A52',
              }}
            >
              <Tag size={10} /> {t.tagName}
            </span>
          ))}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (cust) => {
        const st = STATUS_BADGE[cust.status] || {
          label: cust.status,
          variant: 'neutral',
        };
        return (
          <Badge variant={st.variant} size="small">
            {st.label}
          </Badge>
        );
      },
    },
    {
      header: '',
      id: 'actions',
      headerClassName: 'text-right w-12',
      className: 'text-right',
      cell: renderRowActions,
    },
  ];

  const activeStats = useMemo(() => {
    return {
      total: pagination.totalRecords || 0,
      activeOnPage: items.filter((c) => c.status === 'active').length,
      portalOnPage: items.filter((c) => Boolean(c.userId)).length,
      allergyOnPage: items.filter((c) => c.hasAllergyAlert).length,
    };
  }, [items, pagination.totalRecords]);

  if (isSuperAdmin && !effectiveOrgId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Customer Directory"
          description="Select an organization to browse its customer directory."
        />
        <Card>
          <div className="max-w-md space-y-4">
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
      <PageHeader
        title="Customer Directory"
        description={
          currentBranch?.name
            ? `Showing clients attributed to ${currentBranch.name} (Topbar branch filter).`
            : 'Search, manage, segment, and protect client records across your salon organization.'
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {can('customer_crm.segments_view') && (
              <Button
                variant="outline"
                size="sm"
                icon={Users}
                onClick={() => navigate('/customers/segments')}
              >
                Segments
              </Button>
            )}
            {canExport && (
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                loading={exporting}
                onClick={handleExportCsv}
              >
                Export CSV
              </Button>
            )}
            {canMerge && (
              <Button
                variant="outline"
                size="sm"
                icon={GitMerge}
                onClick={() => navigate('/customers/merge')}
              >
                Merge Duplicates
              </Button>
            )}
            <HasPermission permission="customers.create">
              <Button
                variant="outline"
                size="sm"
                icon={UserPlus}
                onClick={() => setQuickAddOpen(true)}
              >
                Quick Add
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => navigate('/customers/new')}
              >
                New Customer
              </Button>
            </HasPermission>
          </div>
        }
      />

      {/* Compact KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Matching
              </p>
              <p className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">
                {activeStats.total}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary-500/15 text-primary-500 flex items-center justify-center">
              <Users size={18} />
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Active (Page)
              </p>
              <p className="text-2xl font-extrabold text-emerald-500 mt-1">
                {activeStats.activeOnPage}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <UserCheck size={18} />
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Portal Linked
              </p>
              <p className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">
                {activeStats.portalOnPage}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <Mail size={18} />
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Allergy Alerts
              </p>
              <p className="text-2xl font-extrabold text-rose-500 mt-1">
                {activeStats.allergyOnPage}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <ShieldAlert size={18} />
            </div>
          </div>
        </Card>
      </div>

      {/* Filter Bar (Global Topbar controls branch filtering — no duplicate local branch filter) */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-[220px]">
            <SearchInput
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onClear={() => setSearchInput('')}
              placeholder="Search name, phone, email, or CUST code..."
            />
          </div>
          <div className="w-full lg:w-44">
            <CustomSelector
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val || '');
                setPage(1);
              }}
              placeholder="All Statuses"
              isSearchable={false}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
                { value: 'blocked', label: 'Blocked' },
                { value: 'do_not_contact', label: 'Do Not Contact' },
              ]}
            />
          </div>
          <div className="w-full lg:w-44">
            <CustomSelector
              value={sourceFilter}
              onChange={(val) => {
                setSourceFilter(val || '');
                setPage(1);
              }}
              placeholder="All Sources"
              isSearchable={false}
              options={[
                { value: '', label: 'All Sources' },
                { value: 'walk_in', label: 'Walk-in' },
                { value: 'online_portal', label: 'Online Portal' },
                { value: 'phone', label: 'Phone' },
                { value: 'staff_added', label: 'Staff Added' },
              ]}
            />
          </div>
          <div className="w-full lg:w-48">
            <CustomSelector
              value={marketingFilter}
              onChange={(val) => {
                setMarketingFilter(val || '');
                setPage(1);
              }}
              placeholder="Consent: All"
              isSearchable={false}
              options={[
                { value: '', label: 'Consent: All' },
                { value: 'true', label: 'Opted In Only' },
                { value: 'false', label: 'Not Opted In' },
              ]}
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            {(searchInput || statusFilter || sourceFilter || marketingFilter) && (
              <Button
                variant="ghost"
                size="sm"
                icon={RefreshCw}
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                  setStatusFilter('');
                  setSourceFilter('');
                  setMarketingFilter('');
                  setPage(1);
                }}
              >
                Reset
              </Button>
            )}
            <ViewToggle view={viewMode} onChange={handleViewModeChange} />
          </div>
        </div>
      </Card>

      {/* Content Area: Loading / Error / Empty / List DataTable / Grid View */}
      {customersQuery.isError ? (
        <ErrorMessage
          title="Unable to load customers"
          message={
            customersQuery.error?.message ||
            'An error occurred while fetching customer profiles.'
          }
          onRetry={() => customersQuery.refetch()}
        />
      ) : viewMode === 'list' ? (
        <DataTable
          columns={columns}
          data={items}
          loading={customersQuery.isLoading}
          isFetching={customersQuery.isFetching}
          skeletonRows={6}
          emptyMessage="No customer profiles found"
          onRowClick={(row) => navigate(`/customers/${row.id}`)}
          pagination={{
            currentPage: pagination.currentPage || page,
            totalPages: pagination.totalPages || 1,
            totalItems: pagination.totalRecords ?? items.length,
            pageSize: pagination.limit || limit,
            pageSizeOptions: [10, 25, 50, 100],
            onPageChange: setPage,
            onPageSizeChange: (nextSize) => {
              setLimit(nextSize);
              setPage(1);
            },
          }}
        />
      ) : customersQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="No customer profiles found"
            description={
              debouncedSearch || statusFilter || sourceFilter || activeBranchId
                ? 'Try clearing or adjusting your active filters or Topbar branch.'
                : 'Register your first salon client using Quick Add or New Customer.'
            }
            actionLabel={canCreate ? 'Quick Add Customer' : undefined}
            onAction={canCreate ? () => setQuickAddOpen(true) : undefined}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((cust) => {
              const st = STATUS_BADGE[cust.status] || {
                label: cust.status,
                variant: 'neutral',
              };
              const initials = (cust.fullName || 'CU')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .toUpperCase()
                .slice(0, 2);

              return (
                <Card
                  key={cust.id}
                  hover
                  onClick={() => navigate(`/customers/${cust.id}`)}
                  className="p-5 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-primary-500/15 text-primary-500 flex items-center justify-center font-extrabold text-sm shrink-0 overflow-hidden">
                        {cust.profilePhotoUrl ? (
                          <img
                            src={cust.profilePhotoUrl}
                            alt={cust.fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          initials
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[var(--text-primary)] truncate">
                          {cust.fullName}
                        </h3>
                        <p className="text-xs font-mono text-[var(--text-muted)]">
                          {cust.customerCode}
                        </p>
                      </div>
                    </div>
                    {renderRowActions(cust)}
                  </div>

                  <div className="space-y-1 text-xs">
                    {cust.phoneNumber && (
                      <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                        <Phone size={12} className="text-[var(--text-muted)]" />
                        <span>
                          {cust.phoneNormalized ||
                            `${cust.phoneCountryCode || ''} ${cust.phoneNumber}`}
                        </span>
                      </div>
                    )}
                    {cust.email && (
                      <div className="flex items-center gap-1.5 text-[var(--text-muted)] truncate">
                        <Mail size={12} />
                        <span className="truncate">{cust.email}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                      <Building2 size={12} />
                      <span>
                        {cust.registeredBranch?.name || 'All Branches'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-color)]">
                    <div className="flex flex-wrap items-center gap-1">
                      {cust.hasAllergyAlert && (
                        <Badge variant="danger" size="small">
                          Allergy
                        </Badge>
                      )}
                      {cust.userId && (
                        <Badge variant="success" size="small">
                          Portal
                        </Badge>
                      )}
                      {(cust.customerTags || []).slice(0, 2).map((t) => (
                        <span
                          key={t.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{
                            backgroundColor: `${t.tagColor || '#8A4A52'}18`,
                            color: t.tagColor || '#8A4A52',
                          }}
                        >
                          {t.tagName}
                        </span>
                      ))}
                    </div>
                    <Badge variant={st.variant} size="small">
                      {st.label}
                    </Badge>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination
            currentPage={pagination.currentPage || page}
            totalPages={pagination.totalPages || 1}
            totalItems={pagination.totalRecords ?? items.length}
            pageSize={pagination.limit || limit}
            pageSizeOptions={[12, 24, 48, 96]}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setLimit(nextSize);
              setPage(1);
            }}
          />
        </div>
      )}

      <QuickAddCustomerModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        branches={Array.isArray(branches) ? branches : []}
        defaultBranchId={activeBranchId}
        orgId={effectiveOrgId}
      />

      <Modal
        isOpen={Boolean(statusModalTarget)}
        onClose={() => setStatusModalTarget(null)}
        title={`Change Status — ${statusModalTarget?.fullName || ''}`}
        size="small"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setStatusModalTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={updateStatus.isPending}
              onClick={handleConfirmStatus}
            >
              Update Status
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {statusError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
            >
              {statusError}
            </div>
          )}
          <CustomSelector
            label="New Customer Status"
            isSearchable={false}
            isClearable={false}
            value={nextStatus}
            onChange={(val) => {
              setNextStatus(val || 'active');
              setStatusError('');
            }}
            options={statusOptionsForUser}
          />
          {nextStatus === 'blocked' && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-start gap-2">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span>
                Blocking prevents future service package sales and booking
                operations.
              </span>
            </div>
          )}
          <Input
            label="Reason (Optional)"
            maxLength={255}
            showCharCount
            placeholder="Reason for status change..."
            value={statusReason}
            onChange={(e) => setStatusReason(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteError('');
          setDeleteTarget(null);
        }}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleteError('');
          try {
            await remove.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
          } catch (err) {
            setDeleteError(
              extractErrMessage(err, 'Unable to archive customer profile.'),
            );
          }
        }}
        loading={remove.isPending}
        title="Delete Customer Profile?"
        message={
          deleteError
            ? deleteError
            : `Archive "${deleteTarget?.fullName}" (${deleteTarget?.customerCode})? Records with package purchase history, merge history, or linked portal accounts cannot be deleted.`
        }
        confirmText="Archive Customer"
        variant="danger"
      />
    </div>
  );
}
