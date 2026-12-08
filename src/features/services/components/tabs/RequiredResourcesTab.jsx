import { useState } from 'react';
import {
  Armchair,
  Plus,
  Trash2,
  Edit2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../../../components/shared/Button';
import { Badge } from '../../../../components/shared/Badge';
import { Modal } from '../../../../components/shared/Modal';
import { Input } from '../../../../components/shared/Input';
import { CustomSelector } from '../../../../components/shared/CustomSelector';
import { ConfirmDialog } from '../../../../components/shared/ConfirmDialog';
import {
  useRequiredResources,
  useAddRequiredResource,
  useUpdateRequiredResource,
  useDeleteRequiredResource,
} from '../../hooks/useServices';
import { useResourceTypes } from '../../../resources/hooks/useResources';
import { toast } from '../../../../components/shared/Toast';
import {
  sanitizeIntegerInput,
  validateResourceQuantity,
} from '../../utils/serviceValidation';

export const RequiredResourcesTab = ({ serviceId, organizationId, currentBranch }) => {
  const { data } = useRequiredResources(serviceId, organizationId);
  const { data: activeTypesData } = useResourceTypes(
    organizationId,
    { status: 'active', limit: 100 },
    Boolean(organizationId),
  );
  const addMutation = useAddRequiredResource({ serviceId, organizationId });
  const updateMutation = useUpdateRequiredResource({ serviceId, organizationId });
  const deleteMutation = useDeleteRequiredResource({ serviceId, organizationId });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    resourceTypeId: '',
    quantityRequired: '1',
    requirementLevel: 'required',
  });
  const [deletingId, setDeletingId] = useState(null);

  const items = data?.items || [];
  const compatibilityWarnings = data?.branchCompatibilityWarnings || [];
  const activeBranchWarning = currentBranch
    ? compatibilityWarnings.find(
        (w) => w.branchId === currentBranch.id || w.branchName === currentBranch.name,
      )
    : null;

  // Live active Module 14 resource types for picker (inactive types are excluded for new mappings)
  const activeResourceTypeOptions = (activeTypesData?.items || []).map((rt) => ({
    value: rt.id,
    label: `${rt.name} (${rt.category})`,
  }));

  const requirementLevelOptions = [
    { value: 'required', label: 'Required (Hard-blocks booking if no room/station is free)' },
    { value: 'preferred', label: 'Preferred (Optimal assignment; still bookable if room is busy)' },
  ];

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      resourceTypeId: activeResourceTypeOptions[0]?.value || '',
      quantityRequired: '1',
      requirementLevel: 'required',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingId(item.id);
    setForm({
      resourceTypeId: item.resourceTypeId,
      quantityRequired: String(item.quantityRequired),
      requirementLevel: item.requirementLevel,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const qtyError = validateResourceQuantity(form.quantityRequired);
    if (qtyError) {
      toast.error(qtyError);
      return;
    }
    const qty = Number(form.quantityRequired);

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          mappingId: editingId,
          dto: {
            quantityRequired: qty,
            requirementLevel: form.requirementLevel,
          },
        });
      } else {
        await addMutation.mutateAsync({
          resourceTypeId: form.resourceTypeId,
          quantityRequired: qty,
          requirementLevel: form.requirementLevel,
        });
      }
      setIsModalOpen(false);
    } catch {
      // Handled in mutation onError
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await deleteMutation.mutateAsync(deletingId);
      setDeletingId(null);
    } catch {
      // Handled in mutation onError
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
          Physical Resource Allocation
        </span>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">
          Required Rooms, Stations & Equipment
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          Define physical resources needed to execute this service (resource allocation integration). The booking engine checks resource capacity alongside stylist availability to prevent double-booking treatment rooms or specialized machines.
        </p>

        {currentBranch && (
          <div className="pt-2">
            {activeBranchWarning ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Resource limitation at <strong>{currentBranch.name}</strong>: Lacks {activeBranchWarning.missingResourceTypeName}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  All required resources fully available at <strong>{currentBranch.name}</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Branch Compatibility Warnings */}
      {compatibilityWarnings.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Branch Resource Compatibility Warning ({compatibilityWarnings.length})</span>
          </div>
          <p>
            The following branches offer this service but lack sufficient capacity for the required physical resources. Customers may be unable to book slots at these branches:
          </p>
          <ul className="list-disc pl-5 space-y-1 font-mono text-[11px]">
            {compatibilityWarnings.map((w, idx) => (
              <li key={idx}>
                <strong>{w.branchName}</strong> lacks required <em>{w.missingResourceTypeName}</em> (Needs: {w.quantityRequired}, Level: {w.requirementLevel})
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Resource Table Card */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Armchair className="w-4 h-4 text-primary-500" />
              Attached Equipment & Station Allocations
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Specify stations reserved during active appointment slots.
            </p>
          </div>

          <Button type="button" variant="primary" size="sm" onClick={handleOpenAdd}>
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Resource Requirement
          </Button>
        </div>

        {/* Resource List Table */}
        <div className="rounded-xl border border-[var(--border-color)] overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-app)] text-[var(--text-muted)] border-b border-[var(--border-color)] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Resource Type</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Quantity Required</th>
                <th className="py-3 px-4">Requirement Level</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                    No physical resources attached to this service yet. Add a treatment room, chair, or machine to protect against concurrent room double-booking.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--bg-app)] transition-colors">
                    <td className="py-3 px-4 font-bold text-[var(--text-primary)]">
                      {item.resourceType?.name || 'Resource Type'}
                    </td>

                    <td className="py-3 px-4 uppercase text-[10px] font-mono text-[var(--text-muted)]">
                      {item.resourceType?.category || 'General'}
                    </td>

                    <td className="py-3 px-4 font-mono font-medium">
                      {item.quantityRequired} unit(s)
                    </td>

                    <td className="py-3 px-4">
                      {item.requirementLevel === 'required' ? (
                        <Badge variant="primary" size="xs">
                          Required (Hard Block)
                        </Badge>
                      ) : (
                        <Badge variant="outline" size="xs">
                          Preferred (Soft Alloc)
                        </Badge>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-primary-500 hover:bg-primary-500/10 transition-colors"
                          title="Edit requirement"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(item.id)}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Remove requirement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Resource Requirement' : 'Add Required Resource to Service'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingId && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                Resource Type *
              </label>
              <CustomSelector
                options={activeResourceTypeOptions}
                value={form.resourceTypeId}
                onChange={(val) => setForm((prev) => ({ ...prev, resourceTypeId: val }))}
                placeholder={activeResourceTypeOptions.length ? 'Select active resource type...' : 'No active resource types found'}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Quantity Required *"
              type="text"
              inputMode="numeric"
              placeholder="1"
              maxLength={4}
              showCharCount
              value={form.quantityRequired}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  quantityRequired: sanitizeIntegerInput(e.target.value),
                }))
              }
              error={
                form.quantityRequired
                  ? validateResourceQuantity(form.quantityRequired)
                  : ''
              }
              required
            />

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                Requirement Level *
              </label>
              <CustomSelector
                options={requirementLevelOptions}
                value={form.requirementLevel}
                onChange={(val) => setForm((prev) => ({ ...prev, requirementLevel: val }))}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-primary-500/10 border border-primary-500/20 text-xs text-[var(--text-secondary)]">
            <strong>Required vs Preferred:</strong> Required resources will hard-block customer booking slots unless a matching room or equipment is free. Preferred resources allow booking to continue even if no specific room is available.
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={addMutation.isPending || updateMutation.isPending}
            >
              {editingId ? 'Save Requirement' : 'Attach Resource'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Remove Resource Requirement"
        message="Are you sure you want to remove this resource requirement from the service?"
        confirmText="Remove Requirement"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
