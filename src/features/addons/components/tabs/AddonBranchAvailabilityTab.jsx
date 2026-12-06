import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Info,
  PackageCheck,
  RefreshCw,
} from 'lucide-react';
import { Badge } from '../../../../components/shared/Badge';
import { Button } from '../../../../components/shared/Button';
import { Card } from '../../../../components/shared/Card';
import { EmptyState } from '../../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../../components/shared/ErrorMessage';
import { Skeleton } from '../../../../components/shared/Skeleton';
import { Toggle } from '../../../../components/shared/Toggle';
import { toast } from '../../../../components/shared/Toast';
import { useBranch } from '../../../branch/context/BranchContext';
import { usePermission } from '../../../../hooks/usePermission';
import {
  useAddonBranchAvailability,
  useUpdateAddonBranchAvailability,
  useUpdateAddonStatus,
} from '../../hooks/useAddons';

export function AddonBranchAvailabilityTab({
  addon,
  canManageBranches = false,
  canEditAddon = false,
}) {
  const { currentBranch } = useBranch();
  const { isOwner, user } = usePermission();

  const { data, isLoading, isError, error, refetch } =
    useAddonBranchAvailability(addon.id);
  const updateMutation = useUpdateAddonBranchAvailability(addon.id);
  const statusMutation = useUpdateAddonStatus();

  const [everywhereOverride, setEverywhereOverride] = useState(null);
  const [branchOverrides, setBranchOverrides] = useState({});

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        message={error?.message || 'Unable to load branch availability.'}
        onRetry={refetch}
      />
    );
  }

  const availableEverywhere =
    everywhereOverride !== null
      ? everywhereOverride
      : Boolean(data?.availableEverywhere);

  const branchRules = (data?.branches || []).map((b) => {
    const ov = branchOverrides[b.branchId];
    return {
      ...b,
      isAvailable:
        ov?.isAvailable !== undefined ? ov.isAvailable : Boolean(b.isAvailable),
      autoSyncWithStock:
        ov?.autoSyncWithStock !== undefined
          ? ov.autoSyncWithStock
          : Boolean(b.autoSyncWithStock),
    };
  });

  const isStockSyncApplicable = Boolean(data?.isStockSyncApplicable);
  const inventoryAvailable = Boolean(data?.inventoryIntegrationAvailable);
  const allowedBranchIds = user?.allowedBranchIds || [];
  const isBranchEditable = (branchId) => {
    if (!canManageBranches) return false;
    if (isOwner || allowedBranchIds.length === 0) return true;
    return allowedBranchIds.includes(branchId);
  };

  const enabledCount = branchRules.filter((b) => b.isAvailable).length;
  const allDeselectedWhileActive =
    !availableEverywhere &&
    enabledCount === 0 &&
    addon.status === 'active' &&
    branchRules.length > 0;

  const handleToggleEverywhere = (val) => {
    if (!isOwner) return;
    setEverywhereOverride(val);
    if (val) {
      const next = {};
      for (const b of data?.branches || []) {
        next[b.branchId] = {
          ...(branchOverrides[b.branchId] || {}),
          isAvailable: true,
        };
      }
      setBranchOverrides(next);
    }
  };

  const handleToggleBranch = (branchId, nextVal) => {
    setBranchOverrides((prev) => ({
      ...prev,
      [branchId]: {
        ...(prev[branchId] || {}),
        isAvailable: nextVal,
      },
    }));
  };

  const handleToggleAutoSync = (branchId, nextVal) => {
    setBranchOverrides((prev) => ({
      ...prev,
      [branchId]: {
        ...(prev[branchId] || {}),
        autoSyncWithStock: nextVal,
      },
    }));
  };

  const handleSave = async () => {
    if (allDeselectedWhileActive) {
      toast.error(
        'An active add-on must remain available at least at one active branch. Set the add-on INACTIVE instead.',
      );
      return;
    }

    const editableRules = branchRules
      .filter((b) => isBranchEditable(b.branchId))
      .map((b) => ({
        branchId: b.branchId,
        isAvailable: b.isAvailable,
        ...(isStockSyncApplicable
          ? { autoSyncWithStock: b.autoSyncWithStock }
          : {}),
      }));

    await updateMutation.mutateAsync({
      ...(isOwner ? { availableEverywhere } : {}),
      ...(!availableEverywhere || !isOwner ? { branches: editableRules } : {}),
    });
    setEverywhereOverride(null);
    setBranchOverrides({});
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
              Branch Scoping & Stock Sync
            </span>
            <h3 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              Branch Availability
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              By default, add-ons are available at all active branches unless
              explicitly restricted.
            </p>
          </div>

          {currentBranch && (
            <Badge
              variant={
                availableEverywhere ||
                branchRules.find((b) => b.branchId === currentBranch.id)
                  ?.effectiveAvailable
                  ? 'success'
                  : 'warning'
              }
              size="medium"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {currentBranch.name}:{' '}
                {availableEverywhere ||
                branchRules.find((b) => b.branchId === currentBranch.id)
                  ?.effectiveAvailable
                  ? 'Available'
                  : 'Unavailable'}
              </span>
            </Badge>
          )}
        </div>

        {!isOwner && canManageBranches && (
          <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] flex items-start gap-2 text-xs text-[var(--text-muted)]">
            <Info className="w-4 h-4 text-primary-500 shrink-0 mt-0.5" />
            <span>
              As a Branch Manager, you can enable or disable availability and
              stock sync only for your assigned branch(es). Organization-wide
              visibility is managed by the Owner.
            </span>
          </div>
        )}

        {isStockSyncApplicable && !inventoryAvailable && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
            <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              Module 26 Inventory Management is not yet connected in this
              environment. You can pre-configure auto-sync preferences, and live
              branch stock levels will populate once Module 26 is enabled.
            </span>
          </div>
        )}
      </Card>

      {allDeselectedWhileActive && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-300">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
            <div>
              <p className="font-bold">All Branches Deselected</p>
              <p className="mt-0.5">
                Removing all branches does not make this add-on universally
                available—it blocks saving while the add-on is Active. Keep at
                least one branch enabled or set the add-on Inactive instead.
              </p>
            </div>
          </div>
          {canEditAddon && (
            <Button
              variant="warning"
              size="small"
              icon={RefreshCw}
              loading={statusMutation.isPending}
              onClick={() =>
                statusMutation.mutate({ id: addon.id, status: 'inactive' })
              }
            >
              Set Inactive Instead
            </Button>
          )}
        </div>
      )}

      <Card className="p-5 space-y-5">
        {isOwner && (
          <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
            <Toggle
              label="Available Everywhere (All Active Branches)"
              description="Offer this add-on at all current and future organization branches without branch restrictions"
              checked={availableEverywhere}
              disabled={!canManageBranches}
              onChange={handleToggleEverywhere}
            />
          </div>
        )}

        {(!availableEverywhere || !isOwner) && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Branch Controls ({enabledCount} of {branchRules.length} enabled)
              </h4>
            </div>

            {branchRules.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No Active Branches Found"
                description="Create and activate a branch first to configure branch-level availability."
              />
            ) : (
              <div className="space-y-3">
                {branchRules.map((branch) => {
                  const editable = isBranchEditable(branch.branchId);
                  return (
                    <div
                      key={branch.branchId}
                      className={`p-4 rounded-xl border transition-colors ${
                        branch.isAvailable
                          ? 'bg-[var(--bg-app)] border-[var(--border-color)]'
                          : 'bg-[var(--bg-app)]/60 border-[var(--border-color)] opacity-80'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-[var(--text-primary)]">
                              {branch.branchName}
                            </span>
                            <Badge variant="neutral" size="small">
                              {branch.branchCode}
                            </Badge>
                            {branch.branchId === currentBranch?.id && (
                              <Badge variant="primary" size="small">
                                Current Branch
                              </Badge>
                            )}
                            {branch.outOfStockWarning && (
                              <Badge variant="warning" size="small">
                                <AlertTriangle className="w-3 h-3" />
                                Out of stock at this branch
                              </Badge>
                            )}
                            {branch.hiddenDueToZeroStock && (
                              <Badge variant="danger" size="small">
                                Hidden at checkout (0 stock)
                              </Badge>
                            )}
                          </div>

                          {isStockSyncApplicable && (
                            <div className="text-xs text-[var(--text-muted)] flex items-center gap-2">
                              <PackageCheck className="w-3.5 h-3.5 text-primary-500" />
                              {branch.stockStatus?.available ? (
                                <span>
                                  Stock on hand:{' '}
                                  <strong className="text-[var(--text-primary)]">
                                    {branch.stockStatus.stockQuantity}
                                  </strong>
                                </span>
                              ) : (
                                <span>
                                  {branch.stockStatus?.reason ||
                                    'Stock telemetry pending Module 26'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-6">
                          {isStockSyncApplicable && (
                            <Toggle
                              label="Auto-sync with stock"
                              checked={branch.autoSyncWithStock}
                              disabled={!editable}
                              onChange={(val) =>
                                handleToggleAutoSync(branch.branchId, val)
                              }
                            />
                          )}

                          <Toggle
                            label={
                              branch.isAvailable ? 'Available' : 'Disabled'
                            }
                            checked={branch.isAvailable}
                            disabled={!editable}
                            onChange={(val) =>
                              handleToggleBranch(branch.branchId, val)
                            }
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {canManageBranches && (
          <div className="flex justify-end pt-3 border-t border-[var(--border-color)]">
            <Button
              variant="primary"
              loading={updateMutation.isPending}
              disabled={allDeselectedWhileActive}
              onClick={handleSave}
            >
              Save Branch Availability
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

export default AddonBranchAvailabilityTab;
