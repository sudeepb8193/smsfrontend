import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import UnderlineTabs from '../../../components/shared/UnderlineTabs';
import CustomSelector from '../../../components/shared/CustomSelector';
import EmptyState from '../../../components/shared/EmptyState';
import ResourceOverviewTab from '../components/ResourceOverviewTab';
import ResourceTypesTab from '../components/ResourceTypesTab';
import ResourcesTab from '../components/ResourcesTab';
import ResourceAvailabilityTab from '../components/ResourceAvailabilityTab';
import ResourceMaintenanceTab from '../components/ResourceMaintenanceTab';
import ResourceModal from '../components/modals/ResourceModal';
import BulkCreateResourceModal from '../components/modals/BulkCreateResourceModal';
import {
  useBulkCreateResources,
  useCreateResource,
  useResourceOverview,
  useResourceTypes,
} from '../hooks/useResources';
import { useAuth } from '../../../hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import { useOrganisation } from '../../organisation/context/OrganisationContext';
import { useBranch } from '../../branch/context/BranchContext';
import {
  Armchair,
  Building2,
  CalendarOff,
  LayoutDashboard,
  Layers,
  Wrench,
} from 'lucide-react';

const PATH_TO_TAB = {
  '/resources': 'overview',
  '/resources/instances': 'instances',
  '/resources/types': 'types',
  '/resources/availability': 'availability',
  '/resources/maintenance': 'maintenance',
};

const TAB_TO_PATH = {
  overview: '/resources',
  instances: '/resources/instances',
  types: '/resources/types',
  availability: '/resources/availability',
  maintenance: '/resources/maintenance',
};

export default function ResourcesWorkspacePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    can,
    isSuperAdmin,
    isOwner,
  } = usePermission();
  const {
    organisations,
    selectedOrganisation,
    setSelectedOrganisation,
  } = useOrganisation();
  const { branches, currentBranch } = useBranch();

  const organizationId = isSuperAdmin
    ? selectedOrganisation?.id || user?.organizationId
    : user?.organizationId;

  const userRolesNorm = (user?.roles || []).map((r) =>
    String(r).toUpperCase().replace(/[\s_-]+/g, '_'),
  );
  const rolePrimary = String(user?.roleSlug || user?.role || user?.roleName || '')
    .toUpperCase()
    .replace(/[\s_-]+/g, '_');

  const isBranchManager =
    userRolesNorm.includes('BRANCH_MANAGER') || rolePrimary === 'BRANCH_MANAGER';

  const canManageTypes = isSuperAdmin || isOwner;
  const canCreateResource = can('resource.create');
  const canEditResource = can('resource.edit');
  const canDeleteResource = can('resource.delete');
  const canManageMaintenance = isSuperAdmin || isOwner || isBranchManager;

  const activeTab = PATH_TO_TAB[location.pathname] || 'overview';

  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickBulkOpen, setQuickBulkOpen] = useState(false);
  const [blockPrefill, setBlockPrefill] = useState(null);
  const [maintenanceResourceId, setMaintenanceResourceId] = useState('');
  const [openMaintenanceSignal, setOpenMaintenanceSignal] = useState(false);

  const {
    data: overview,
    isLoading: overviewLoading,
    isError: overviewError,
    refetch: refetchOverview,
  } = useResourceOverview(organizationId, currentBranch?.id);

  const { data: typesData } = useResourceTypes(
    organizationId,
    { limit: 100 },
    Boolean(organizationId),
  );
  const resourceTypes = typesData?.items || [];

  const createResourceMutation = useCreateResource(organizationId);
  const bulkCreateMutation = useBulkCreateResources(organizationId);

  const tabs = useMemo(() => {
    const list = [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'instances', label: 'Resources', icon: Armchair },
      { id: 'types', label: 'Resource Types', icon: Layers },
      { id: 'availability', label: 'Availability & Blocking', icon: CalendarOff },
    ];
    if (canManageMaintenance) {
      list.push({ id: 'maintenance', label: 'Maintenance History', icon: Wrench });
    }
    return list;
  }, [canManageMaintenance]);

  const handleTabChange = (tabId) => {
    navigate(TAB_TO_PATH[tabId] || '/resources');
  };

  if (!organizationId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Resource Management"
          description="Select an organization to manage resource types, physical stations, availability blocks, and maintenance."
        />
        <EmptyState
          icon={Building2}
          title="No Organization Selected"
          description="Choose an organization from the platform directory or top selector to view its resources."
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="Resource Management"
        description="Manage physical rooms, chairs, beds, equipment, availability blocks, and maintenance history."
        action={
          isSuperAdmin && organisations.length > 0 ? (
            <div className="w-64">
              <CustomSelector
                value={organizationId}
                onChange={(val) => setSelectedOrganisation(val)}
                options={organisations.map((o) => ({
                  value: o.id,
                  label: o.name,
                }))}
                placeholder="Select organization..."
                isClearable={false}
              />
            </div>
          ) : null
        }
      />

      <UnderlineTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={handleTabChange}
        showBorder
      />

      {activeTab === 'overview' && (
        <ResourceOverviewTab
          overview={overview}
          loading={overviewLoading}
          isError={overviewError}
          onRetry={refetchOverview}
          onNavigateTab={handleTabChange}
          canCreateResource={canCreateResource}
          canManageMaintenance={canManageMaintenance}
          onOpenCreateResource={() => setQuickCreateOpen(true)}
          onOpenBulkCreate={() => setQuickBulkOpen(true)}
          onOpenCreateBlock={() => {
            setBlockPrefill({ branchId: currentBranch?.id || branches[0]?.id || '' });
            handleTabChange('availability');
          }}
          onOpenCreateMaintenance={() => {
            setMaintenanceResourceId('');
            setOpenMaintenanceSignal(true);
            handleTabChange('maintenance');
          }}
        />
      )}

      {activeTab === 'instances' && (
        <ResourcesTab
          key={`instances-${currentBranch?.id || 'default'}`}
          organizationId={organizationId}
          branches={branches}
          activeBranchId={currentBranch?.id || branches[0]?.id || ''}
          allowBranchSelect={isSuperAdmin}
          canCreate={canCreateResource}
          canEdit={canEditResource}
          canDelete={canDeleteResource}
          canManageMaintenance={canManageMaintenance}
          onQuickBlockResource={(resource) => {
            setBlockPrefill({
              resourceId: resource.id,
              branchId: resource.branchId,
            });
            handleTabChange('availability');
          }}
          onQuickLogMaintenance={(resource) => {
            setMaintenanceResourceId(resource.id);
            setOpenMaintenanceSignal(true);
            handleTabChange('maintenance');
          }}
        />
      )}

      {activeTab === 'types' && (
        <ResourceTypesTab
          organizationId={organizationId}
          canManageTypes={canManageTypes}
        />
      )}

      {activeTab === 'availability' && (
        <ResourceAvailabilityTab
          key={`availability-${currentBranch?.id || 'default'}`}
          organizationId={organizationId}
          branches={branches}
          activeBranchId={currentBranch?.id || branches[0]?.id || ''}
          allowBranchSelect={isSuperAdmin}
          canCreate={canCreateResource}
          canEdit={canEditResource}
          canDelete={canDeleteResource}
          initialPrefill={blockPrefill}
          onClearInitialPrefill={() => setBlockPrefill(null)}
        />
      )}

      {activeTab === 'maintenance' && canManageMaintenance && (
        <ResourceMaintenanceTab
          key={`maintenance-${currentBranch?.id || 'default'}`}
          organizationId={organizationId}
          branches={branches}
          activeBranchId={currentBranch?.id || branches[0]?.id || ''}
          allowBranchSelect={isSuperAdmin}
          canManageMaintenance={canManageMaintenance}
          initialResourceId={maintenanceResourceId}
          openModalSignal={openMaintenanceSignal}
          onClearModalSignal={() => {
            setOpenMaintenanceSignal(false);
            setMaintenanceResourceId('');
          }}
        />
      )}

      {/* Quick Create Modals accessible from Overview */}
      <ResourceModal
        isOpen={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        onSubmit={(dto) => createResourceMutation.mutateAsync(dto)}
        resourceTypes={resourceTypes}
        branches={branches}
        defaultBranchId={currentBranch?.id || branches[0]?.id || ''}
        allowBranchSelect={isSuperAdmin}
        loading={createResourceMutation.isPending}
      />

      <BulkCreateResourceModal
        isOpen={quickBulkOpen}
        onClose={() => setQuickBulkOpen(false)}
        onSubmit={(dto) => bulkCreateMutation.mutateAsync(dto)}
        resourceTypes={resourceTypes}
        branches={branches}
        defaultBranchId={currentBranch?.id || branches[0]?.id || ''}
        allowBranchSelect={isSuperAdmin}
        loading={bulkCreateMutation.isPending}
      />
    </div>
  );
}
