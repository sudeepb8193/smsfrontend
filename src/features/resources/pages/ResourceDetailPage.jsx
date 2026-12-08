import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import Skeleton from '../../../components/shared/Skeleton';
import UnderlineTabs from '../../../components/shared/UnderlineTabs';
import CustomSelector from '../../../components/shared/CustomSelector';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import Modal from '../../../components/shared/Modal';
import { renderResourceIcon } from '../../../components/shared/IconPicker';
import ResourceModal from '../components/modals/ResourceModal';
import ResourceBlockModal from '../components/modals/ResourceBlockModal';
import MaintenanceLogModal from '../components/modals/MaintenanceLogModal';
import {
  useCancelResourceBlock,
  useCreateMaintenanceLog,
  useCreateResourceBlock,
  useDeleteResource,
  useResourceDetail,
  useResourceMaintenanceHistory,
  useResourceTypes,
  useUpdateMaintenanceLog,
  useUpdateMaintenanceStatus,
  useUpdateResource,
  useUpdateResourceStatus,
} from '../hooks/useResources';
import { useAuth } from '../../../hooks/useAuth';
import { usePermission } from '../../../hooks/usePermission';
import { useOrganisation } from '../../organisation/context/OrganisationContext';
import { useBranch } from '../../branch/context/BranchContext';
import {
  BLOCK_REASON_META,
  MAINTENANCE_STATUS_META,
  MAINTENANCE_TYPE_META,
  RESOURCE_STATUS_META,
  RESOURCE_STATUS_OPTIONS,
  formatDateNice,
  formatTime12,
} from '../utils/resourceHelpers';
import {
  ArrowLeft,
  Building2,
  CalendarOff,
  CheckCircle2,
  Edit2,
  Trash2,
  Wrench,
} from 'lucide-react';

export default function ResourceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { can, isSuperAdmin, isOwner } = usePermission();
  const { selectedOrganisation } = useOrganisation();
  const { branches } = useBranch();

  const organizationId = isSuperAdmin
    ? selectedOrganisation?.id || user?.organizationId
    : user?.organizationId;

  const userRolesNorm = (user?.roles || []).map((r) =>
    String(r).toUpperCase().replace(/[\s_-]+/g, '_'),
  );
  const isBranchManager = userRolesNorm.includes('BRANCH_MANAGER');
  const canEdit = can('resource.edit');
  const canDelete = can('resource.delete');
  const canCreate = can('resource.create');
  const canManageMaintenance = isSuperAdmin || isOwner || isBranchManager;

  const [activeTab, setActiveTab] = useState(canManageMaintenance ? 'maintenance' : 'blocks');
  const [editOpen, setEditOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [retireOpen, setRetireOpen] = useState(false);
  const [retireConflicts, setRetireConflicts] = useState([]);
  const [reactivatePromptLog, setReactivatePromptLog] = useState(null);

  const { data: resource, isLoading, isError } = useResourceDetail(organizationId, id);
  const { data: typesData } = useResourceTypes(organizationId, { limit: 100 });
  const { data: maintHistory } = useResourceMaintenanceHistory(
    organizationId,
    id,
    { limit: 25 },
    Boolean(canManageMaintenance && id),
  );

  const updateResourceMutation = useUpdateResource(organizationId);
  const statusMutation = useUpdateResourceStatus(organizationId);
  const deleteMutation = useDeleteResource(organizationId);
  const createBlockMutation = useCreateResourceBlock(organizationId);
  const cancelBlockMutation = useCancelResourceBlock(organizationId);
  const createMaintMutation = useCreateMaintenanceLog(organizationId);
  const updateMaintMutation = useUpdateMaintenanceLog(organizationId);
  const maintStatusMutation = useUpdateMaintenanceStatus(organizationId);

  if (isLoading) {
    return (
      <div className="space-y-4 pb-12">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !resource) {
    return (
      <Card>
        <div className="py-10 text-center space-y-3">
          <div className="text-base font-bold text-rose-500">Resource Not Found</div>
          <Button variant="primary" onClick={() => navigate('/resources/instances')}>
            Back to Resources
          </Button>
        </div>
      </Card>
    );
  }

  const statusMeta = RESOURCE_STATUS_META[resource.status] || RESOURCE_STATUS_META.active;
  const maintenanceLogs = maintHistory?.items || resource.maintenanceLogs || [];
  const blockedTimes = resource.blockedTimes || [];

  const handleStatusSelect = async (nextStatus) => {
    if (nextStatus === resource.status) return;
    if (nextStatus === 'retired') {
      setRetireConflicts([]);
      setRetireOpen(true);
      return;
    }
    await statusMutation.mutateAsync({ id: resource.id, dto: { status: nextStatus } });
  };

  const handleConfirmRetire = async () => {
    try {
      await statusMutation.mutateAsync({ id: resource.id, dto: { status: 'retired' } });
      setRetireOpen(false);
    } catch (err) {
      setRetireConflicts(
        err?.details?.affectedAppointments || err?.data?.affectedAppointments || [],
      );
    }
  };

  const handleSaveMaintenance = async ({ id: mId, dto }) => {
    const res = mId
      ? await updateMaintMutation.mutateAsync({ id: mId, dto })
      : await createMaintMutation.mutateAsync(dto);

    if (res?.requiresReactivationConfirmation && res?.maintenanceLog) {
      setReactivatePromptLog(res.maintenanceLog);
    }
  };

  const handleCompleteMaintenance = async (log) => {
    const res = await maintStatusMutation.mutateAsync({
      id: log.id,
      dto: {
        status: 'completed',
        endDate: log.endDate || new Date().toISOString().slice(0, 10),
      },
    });
    if (res?.requiresReactivationConfirmation) {
      setReactivatePromptLog(res.maintenanceLog || log);
    }
  };

  const tabs = [
    ...(canManageMaintenance
      ? [
          {
            id: 'maintenance',
            label: 'Maintenance History',
            icon: Wrench,
            count: maintenanceLogs.length,
          },
        ]
      : []),
    {
      id: 'blocks',
      label: 'Blocked Windows',
      icon: CalendarOff,
      count: blockedTimes.length,
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <button
          type="button"
          onClick={() => navigate('/resources/instances')}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-primary-500 transition cursor-pointer"
        >
          <ArrowLeft size={14} /> Back to Resources
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary-500/15 text-primary-500 flex items-center justify-center shrink-0">
              {renderResourceIcon(
                resource.resourceType?.iconKey,
                resource.resourceType?.category,
                'w-7 h-7',
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {resource.label}
                </h1>
                <Badge variant={statusMeta.variant} size="medium">
                  {statusMeta.label}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-[var(--text-muted)]">
                <span>Type: {resource.resourceType?.name}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Building2 size={13} />
                  {resource.branch?.name}
                </span>
                <span>•</span>
                <span>Capacity: {resource.capacity}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && resource.status !== 'retired' && (
              <div className="w-44">
                <CustomSelector
                  size="sm"
                  value={resource.status}
                  onChange={handleStatusSelect}
                  options={RESOURCE_STATUS_OPTIONS}
                  isSearchable={false}
                  isClearable={false}
                />
              </div>
            )}

            {canEdit && resource.status !== 'retired' && (
              <Button
                variant="outline"
                size="small"
                icon={Edit2}
                onClick={() => setEditOpen(true)}
              >
                Edit
              </Button>
            )}

            {canCreate && resource.status !== 'retired' && (
              <Button
                variant="secondary"
                size="small"
                icon={CalendarOff}
                onClick={() => setBlockModalOpen(true)}
              >
                Block Time
              </Button>
            )}

            {canManageMaintenance && resource.status !== 'retired' && (
              <Button
                variant="primary"
                size="small"
                icon={Wrench}
                onClick={() => {
                  setEditingMaintenance(null);
                  setMaintenanceModalOpen(true);
                }}
              >
                Log Maintenance
              </Button>
            )}

            {canDelete && (
              <Button
                variant="danger"
                size="small"
                icon={Trash2}
                onClick={() => setDeleteOpen(true)}
              >
                Delete
              </Button>
            )}
          </div>
        </div>

        {resource.notes && (
          <div className="p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
            <strong>Notes:</strong> {resource.notes}
          </div>
        )}
      </div>

      <UnderlineTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} showBorder />

      {/* Maintenance Timeline */}
      {activeTab === 'maintenance' && canManageMaintenance && (
        <Card
          title="Maintenance Timeline"
          subtitle={`Total historical spend: ${Number(
            maintHistory?.totalCost ?? resource.totalMaintenanceCost ?? 0,
          ).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        >
          {maintenanceLogs.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No maintenance history recorded for this resource yet.
            </div>
          ) : (
            <div className="space-y-3">
              {maintenanceLogs.map((log) => {
                const tm =
                  MAINTENANCE_TYPE_META[log.maintenanceType] || MAINTENANCE_TYPE_META.scheduled;
                const sm = MAINTENANCE_STATUS_META[log.status] || MAINTENANCE_STATUS_META.open;
                return (
                  <div
                    key={log.id}
                    className="p-4 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)] flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={tm.variant} size="small">
                          {tm.label}
                        </Badge>
                        <Badge variant={sm.variant} size="small">
                          {sm.label}
                        </Badge>
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          {formatDateNice(log.startDate)} →{' '}
                          {log.endDate ? formatDateNice(log.endDate) : 'Ongoing'}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[var(--text-primary)]">
                        {log.reportedIssue || 'Routine maintenance entry'}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-3">
                        <span>Vendor: {log.vendorName || 'Internal'}</span>
                        {log.costAmount !== null && log.costAmount !== undefined && (
                          <span>
                            Cost:{' '}
                            <strong className="font-mono text-[var(--text-primary)]">
                              {Number(log.costAmount).toFixed(2)}
                            </strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {log.status !== 'completed' && (
                        <Button
                          variant="outline"
                          size="small"
                          icon={CheckCircle2}
                          onClick={() => handleCompleteMaintenance(log)}
                        >
                          Complete
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="small"
                        icon={Edit2}
                        onClick={() => {
                          setEditingMaintenance(log);
                          setMaintenanceModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Blocked Windows */}
      {activeTab === 'blocks' && (
        <Card title="Scheduled Availability Blocks">
          {blockedTimes.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              No blocked windows scheduled for this resource.
            </div>
          ) : (
            <div className="space-y-2.5">
              {blockedTimes.map((b) => {
                const rm = BLOCK_REASON_META[b.reasonCategory] || BLOCK_REASON_META.other;
                const isOngoing = Boolean(b.isRecurring && !b.recurrenceEndDate);
                return (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-[var(--text-primary)]">
                        {formatDateNice(b.blockDate)} • {formatTime12(b.startTime)} –{' '}
                        {formatTime12(b.endTime)}
                      </div>
                      {b.note && (
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{b.note}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={rm.variant} size="small">
                        {rm.label}
                      </Badge>
                      {isOngoing && (
                        <Badge variant="warning" size="small">
                          Ongoing — no end date set.
                        </Badge>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="small"
                          icon={Trash2}
                          onClick={() => cancelBlockMutation.mutateAsync(b.id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Modals */}
      <ResourceModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={(dto) => updateResourceMutation.mutateAsync({ id: resource.id, dto })}
        initialData={resource}
        resourceTypes={typesData?.items || []}
        branches={branches}
        loading={updateResourceMutation.isPending}
      />

      <ResourceBlockModal
        isOpen={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        onSubmit={({ dto }) => createBlockMutation.mutateAsync(dto)}
        prefill={{ resourceId: resource.id, branchId: resource.branchId }}
        resources={[resource]}
        branches={branches}
        currentBranchId={resource.branchId}
        loading={createBlockMutation.isPending}
      />

      <MaintenanceLogModal
        isOpen={maintenanceModalOpen}
        onClose={() => {
          setMaintenanceModalOpen(false);
          setEditingMaintenance(null);
        }}
        onSubmit={handleSaveMaintenance}
        initialData={editingMaintenance}
        resources={[resource]}
        defaultResourceId={resource.id}
        loading={createMaintMutation.isPending || updateMaintMutation.isPending}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await deleteMutation.mutateAsync(resource.id);
          navigate('/resources/instances');
        }}
        title="Delete Resource"
        message={`Delete "${resource.label}"? Resources with historical bookings or active maintenance cannot be deleted.`}
        confirmText="Delete"
        variant="danger"
        loading={deleteMutation.isPending}
      />

      <Modal
        isOpen={retireOpen}
        onClose={() => {
          setRetireOpen(false);
          setRetireConflicts([]);
        }}
        title={`Retire "${resource.label}"?`}
        size="small"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="secondary" onClick={() => setRetireOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={statusMutation.isPending}
              onClick={handleConfirmRetire}
            >
              Confirm Retire
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <p>Retiring permanently removes this resource from future bookings.</p>
          {retireConflicts.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 space-y-1">
              <div className="font-bold">
                Future appointments must be reassigned first:
              </div>
              <ul className="list-disc pl-4 font-mono text-[11px]">
                {retireConflicts.map((c, idx) => (
                  <li key={idx}>
                    {c.appointmentDate} {c.startTime}–{c.endTime}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(reactivatePromptLog)}
        onCancel={() => setReactivatePromptLog(null)}
        onConfirm={async () => {
          const target = reactivatePromptLog;
          setReactivatePromptLog(null);
          await maintStatusMutation.mutateAsync({
            id: target.id,
            dto: { status: 'completed', reactivateResource: true },
          });
        }}
        title="Return Resource to Active?"
        message={`Maintenance for "${resource.label}" is completed. Return this resource back to Active status for bookings?`}
        confirmText="Set Active"
        cancelText="Keep Under Maintenance"
        variant="success"
      />
    </div>
  );
}
