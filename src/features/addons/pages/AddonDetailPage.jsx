import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Clock,
  Info,
  Layers,
  Package,
  Pencil,
  Percent,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge } from '../../../components/shared/Badge';
import { Button } from '../../../components/shared/Button';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog';
import { ErrorMessage } from '../../../components/shared/ErrorMessage';
import { Skeleton } from '../../../components/shared/Skeleton';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { usePermission } from '../../../hooks/usePermission';
import { AddonFormModal } from '../components/AddonFormModal';
import { AddonBranchAvailabilityTab } from '../components/tabs/AddonBranchAvailabilityTab';
import { AddonCommissionTab } from '../components/tabs/AddonCommissionTab';
import { AddonOverviewTab } from '../components/tabs/AddonOverviewTab';
import { CompatibleServicesTab } from '../components/tabs/CompatibleServicesTab';
import {
  useAddonDetail,
  useDeleteAddon,
  useUpdateAddon,
  useUpdateAddonStatus,
} from '../hooks/useAddons';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../utils/addonValidation';

export default function AddonDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = usePermission();

  const canEdit = can('addons.edit');
  const canDelete = can('addons.delete');
  const canManageBranches = can('addons.branch_availability');
  const canManageCommission = can('addons.commission');

  const { data: addon, isLoading, isError, error, refetch } =
    useAddonDetail(id);
  const updateMutation = useUpdateAddon(id, {
    onSuccess: () => setShowEditModal(false),
  });
  const statusMutation = useUpdateAddonStatus({
    onSuccess: () => setShowDeactivateOffer(false),
  });
  const deleteMutation = useDeleteAddon({
    onSuccess: () => navigate('/addons'),
    onError: (err) => {
      if (err?.code === 'CANNOT_DELETE_REFERENCED_ADDON') {
        setShowDeleteConfirm(false);
        setShowDeactivateOffer(true);
      }
    },
  });

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeactivateOffer, setShowDeactivateOffer] = useState(false);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Info },
    ...(canEdit
      ? [
          {
            id: 'services',
            label: 'Compatible Services',
            icon: Layers,
            count: addon?.serviceMappingsCount ?? 0,
          },
        ]
      : []),
    ...(canManageBranches || canEdit
      ? [
          {
            id: 'availability',
            label: 'Branch Availability',
            icon: Building2,
          },
        ]
      : []),
    ...(canManageCommission
      ? [{ id: 'commission', label: 'Commission', icon: Percent }]
      : []),
  ];

  const requestedTab = searchParams.get('tab') || 'overview';
  const activeTab = tabs.some((t) => t.id === requestedTab)
    ? requestedTab
    : 'overview';

  const handleTabChange = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !addon) {
    return (
      <div className="space-y-4">
        <ErrorMessage
          message={
            error?.message || 'The requested add-on could not be loaded.'
          }
          onRetry={refetch}
        />
        <Button variant="secondary" onClick={() => navigate('/addons')}>
          Back to Add-ons
        </Button>
      </div>
    );
  }

  const isServiceAddon = addon.addonType === 'service_addon';

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Header Card */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <button
            type="button"
            onClick={() => navigate('/addons')}
            className="hover:text-primary-500 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Add-ons
          </button>
          <span>/</span>
          <span className="text-[var(--text-primary)] font-bold truncate">
            {addon.name}
          </span>
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden shrink-0 flex items-center justify-center">
              {addon.imageUrl ? (
                <img
                  src={addon.imageUrl}
                  alt={addon.name}
                  className="w-full h-full object-cover"
                />
              ) : isServiceAddon ? (
                <Sparkles className="w-6 h-6 text-primary-500" />
              ) : (
                <Package className="w-6 h-6 text-primary-500" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[var(--text-primary)]">
                  {addon.name}
                </h1>
                <Badge
                  variant={isServiceAddon ? 'primary' : 'secondary'}
                  size="small"
                >
                  {isServiceAddon ? 'Service Add-on' : 'Product Add-on'}
                </Badge>
                <Badge
                  variant={addon.status === 'active' ? 'success' : 'warning'}
                  size="small"
                >
                  {addon.status === 'active' ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] mt-1">
                <span className="font-mono">/{addon.slug}</span>
                <span>•</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {formatCurrency(addon.priceAmount)}
                </span>
                {isServiceAddon && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-primary-500" />
                      {formatDurationMinutes(addon.durationMinutes)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <>
                <Button
                  variant="secondary"
                  size="small"
                  icon={RefreshCw}
                  loading={statusMutation.isPending}
                  onClick={() =>
                    statusMutation.mutate({
                      id: addon.id,
                      status: addon.status === 'active' ? 'inactive' : 'active',
                    })
                  }
                >
                  {addon.status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
                <Button
                  variant="primary"
                  size="small"
                  icon={Pencil}
                  onClick={() => setShowEditModal(true)}
                >
                  Edit Add-on
                </Button>
              </>
            )}
            {canDelete && (
              <Button
                variant="danger"
                size="small"
                icon={Trash2}
                onClick={() => setShowDeleteConfirm(true)}
              >
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="p-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
        <UnderlineTabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={handleTabChange}
        />
      </div>

      {/* Active Tab Content */}
      <div className="min-h-[360px]">
        {activeTab === 'overview' && (
          <AddonOverviewTab
            addon={addon}
            canEdit={canEdit}
            onEdit={() => setShowEditModal(true)}
          />
        )}
        {activeTab === 'services' && canEdit && (
          <CompatibleServicesTab addonId={addon.id} canEdit={canEdit} />
        )}
        {activeTab === 'availability' && (canManageBranches || canEdit) && (
          <AddonBranchAvailabilityTab
            addon={addon}
            canManageBranches={canManageBranches}
            canEditAddon={canEdit}
          />
        )}
        {activeTab === 'commission' && canManageCommission && (
          <AddonCommissionTab addonId={addon.id} canEdit={canManageCommission} />
        )}
      </div>

      <AddonFormModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        initialData={addon}
        isLoading={updateMutation.isPending}
        onSubmit={(payload) => updateMutation.mutateAsync(payload)}
      />

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => deleteMutation.mutate(addon.id)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete Add-on"
        message={`Delete "${addon.name}"? Deletion is permitted only if zero historical appointments or invoice line items reference it.`}
        confirmText="Delete Add-on"
      />

      <ConfirmDialog
        isOpen={showDeactivateOffer}
        onClose={() => setShowDeactivateOffer(false)}
        onConfirm={() =>
          statusMutation.mutate({ id: addon.id, status: 'inactive' })
        }
        loading={statusMutation.isPending}
        variant="warning"
        title="Add-on Referenced by Transactions"
        message={`"${addon.name}" cannot be deleted because historical appointments or invoice line items reference it. Set its status to INACTIVE instead?`}
        confirmText="Set Inactive"
      />
    </div>
  );
}
