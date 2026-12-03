import React, { useState, useEffect } from 'react';
import {
  Building2,
  Check,
  AlertTriangle,
  Info,
  CheckCircle2,
  Users,
  Store,
} from 'lucide-react';
import { Toggle } from '../../../../components/shared/Toggle';
import { Button } from '../../../../components/shared/Button';
import { Badge } from '../../../../components/shared/Badge';
import {
  useBranchAvailability,
  useUpdateBranchAvailability,
} from '../../hooks/useServices';
import { toast } from '../../../../components/shared/Toast';

export const BranchAvailabilityTab = ({ serviceId, organizationId, currentBranch }) => {
  const { data, isLoading } = useBranchAvailability(serviceId, organizationId);
  const updateMutation = useUpdateBranchAvailability({ serviceId, organizationId });

  const [availableEverywhere, setAvailableEverywhere] = useState(true);
  const [selectedBranchIds, setSelectedBranchIds] = useState([]);
  const [impactWarnings, setImpactWarnings] = useState([]);

  useEffect(() => {
    if (data) {
      setAvailableEverywhere(Boolean(data.availableEverywhere));
      const activeBranchIds = (data.branches || [])
        .filter((b) => b.isAvailable)
        .map((b) => b.branchId);
      setSelectedBranchIds(activeBranchIds);
      setImpactWarnings([]);
    }
  }, [data]);

  const branches = data?.branches || [];

  const handleToggleEverywhere = (val) => {
    setAvailableEverywhere(val);
    if (val) {
      // If toggled to everywhere, check all branches
      setSelectedBranchIds(branches.map((b) => b.branchId));
    }
  };

  const handleBranchCheckboxChange = (branchId) => {
    setSelectedBranchIds((prev) =>
      prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId],
    );
  };

  const handleSelectAll = () => {
    setSelectedBranchIds(branches.map((b) => b.branchId));
  };

  const handleDeselectAll = () => {
    setSelectedBranchIds([]);
  };

  const handleSave = async () => {
    if (!availableEverywhere && selectedBranchIds.length === 0) {
      toast.error(
        'A service must be available in at least one branch. To stop offering it everywhere, discontinue the service instead.',
      );
      return;
    }

    try {
      const res = await updateMutation.mutateAsync({
        availableEverywhere,
        availableBranchIds: availableEverywhere ? undefined : selectedBranchIds,
      });

      if (res?.staffImpactWarnings && res.staffImpactWarnings.length > 0) {
        setImpactWarnings(res.staffImpactWarnings);
      } else {
        setImpactWarnings([]);
      }
    } catch {
      // Handled in mutation onError
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info Banner */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
          Branch Scoping & Availability
        </span>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          Service Location Availability
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          Control which salon branches offer this service. By default, services are offered at all organization locations unless explicitly restricted to specific branches.
        </p>

        {currentBranch && (
          <div className="pt-2">
            {availableEverywhere || selectedBranchIds.includes(currentBranch.id) ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Currently Available at <strong>{currentBranch.name}</strong> (Selected in top bar)
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Currently Hidden at <strong>{currentBranch.name}</strong> (Not in selected branches)
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Staff Impact Warnings Banner */}
      {impactWarnings.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Staff Assignment Impact Warning ({impactWarnings.length})</span>
          </div>
          <p>
            The following stylists are assigned to perform this service at branches that were just excluded from availability. Their assignments have been preserved, but customers will no longer be able to book this service at those locations:
          </p>
          <ul className="list-disc pl-5 space-y-1 font-mono text-[11px]">
            {impactWarnings.map((w, idx) => (
              <li key={idx}>
                <strong>{w.staffName}</strong> at <em>{w.branchName}</em>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Availability Controls */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-6">
        <div className="p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
          <Toggle
            label="Available Everywhere"
            description="Offer this service across all current and future organization branches automatically"
            checked={availableEverywhere}
            onChange={handleToggleEverywhere}
          />
        </div>

        {/* Explicit Branch Selection */}
        {!availableEverywhere && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Select Permitted Locations ({selectedBranchIds.length} of {branches.length} selected)
                </h4>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Only the checked branches will show this service in their booking catalog and POS menu.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="xs" onClick={handleSelectAll}>
                  Select All
                </Button>
                <Button type="button" variant="ghost" size="xs" onClick={handleDeselectAll}>
                  Deselect All
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {branches.map((branch) => {
                const isChecked = selectedBranchIds.includes(branch.branchId);
                const hasAssignedStaff = branch.assignedStaffCount > 0;

                return (
                  <label
                    key={branch.branchId}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isChecked
                        ? 'bg-primary-500/5 border-primary-500/30 shadow-xs'
                        : 'bg-[var(--bg-app)] border-[var(--border-color)] hover:border-[var(--border-hover)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleBranchCheckboxChange(branch.branchId)}
                      className="mt-0.5 w-4 h-4 rounded text-primary-500 focus:ring-primary-500/30 border-[var(--border-color)] cursor-pointer"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {branch.name}
                          </span>
                          {branch.branchId === currentBranch?.id && (
                            <Badge variant="primary" size="xs">
                              Active
                            </Badge>
                          )}
                        </div>
                        <Badge
                          variant={branch.status === 'active' ? 'success' : 'warning'}
                          size="xs"
                        >
                          {branch.status}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[10px] text-[var(--text-muted)]">
                        <span className="font-mono">{branch.code}</span>
                        {hasAssignedStaff && (
                          <span className="flex items-center gap-1 text-sky-500 font-medium">
                            <Users className="w-3 h-3" />
                            {branch.assignedStaffCount} stylist(s) assigned
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Save Button */}
        <div className="flex items-center justify-end pt-4 border-t border-[var(--border-color)]">
          <Button
            type="button"
            variant="primary"
            onClick={handleSave}
            isLoading={updateMutation.isPending}
          >
            Save Availability Configuration
          </Button>
        </div>
      </div>
    </div>
  );
};
