import React, { useState } from 'react';
import {
  DollarSign,
  Plus,
  Calendar,
  Clock,
  Trash2,
  Edit2,
  TrendingUp,
  Percent,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../../../../components/shared/Button';
import { Badge } from '../../../../components/shared/Badge';
import { Modal } from '../../../../components/shared/Modal';
import { Input } from '../../../../components/shared/Input';
import { DatePicker } from '../../../../components/shared/DatePicker';
import { ConfirmDialog } from '../../../../components/shared/ConfirmDialog';
import { CustomSelector } from '../../../../components/shared/CustomSelector';
import {
  useBranchPricing,
  useCreateBranchPricing,
  useUpdateBranchPricing,
  useDeleteBranchPricing,
  useBulkPriceAdjust,
} from '../../hooks/useServices';
import { toast } from '../../../../components/shared/Toast';
import {
  sanitizeDecimalInput,
  sanitizeSignedDecimalInput,
  sanitizeIntegerInput,
  validatePrice,
  validateDuration,
  validateBulkPercentage,
} from '../../utils/serviceValidation';

export const PricingTab = ({ serviceId, organizationId, currentBranch }) => {
  const { data, isLoading } = useBranchPricing(serviceId, organizationId);
  const createOverrideMutation = useCreateBranchPricing({ serviceId, organizationId });
  const updateOverrideMutation = useUpdateBranchPricing({ serviceId, organizationId });
  const deleteOverrideMutation = useDeleteBranchPricing({ serviceId, organizationId });
  const bulkAdjustMutation = useBulkPriceAdjust({ organizationId });

  // Override Form Modal State
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState(currentBranch?.id || '');
  const [overrideForm, setOverrideForm] = useState({
    priceAmount: '',
    durationOverrideMinutes: '',
    effectiveFrom: new Date().toISOString().split('T')[0],
    effectiveTo: '',
  });
  const [editingOverrideId, setEditingOverrideId] = useState(null);

  // Bulk Price Modal State
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkPercent, setBulkPercent] = useState('5');
  const [bulkEffectiveFrom, setBulkEffectiveFrom] = useState(new Date().toISOString().split('T')[0]);
  const [bulkPreview, setBulkPreview] = useState(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);

  // Delete Dialog State
  const [deletingOverrideId, setDeletingOverrideId] = useState(null);

  const basePrice = data?.service ? Number(data.service.basePriceAmount) : 0;
  const branchSummaries = data?.branchPricingSummary || [];

  const handleOpenAddOverride = (branchId = '') => {
    setEditingOverrideId(null);
    setSelectedBranchId(branchId || currentBranch?.id || '');
    setOverrideForm({
      priceAmount: String(basePrice),
      durationOverrideMinutes: '',
      effectiveFrom: new Date().toISOString().split('T')[0],
      effectiveTo: '',
    });
    setIsOverrideModalOpen(true);
  };

  const handleOpenEditOverride = (summary) => {
    const override = summary.activeOverride || summary.futureOverride || summary.allOverrides[0];
    if (!override) return;

    setEditingOverrideId(override.id);
    setSelectedBranchId(summary.branchId);
    setOverrideForm({
      priceAmount: String(override.priceAmount),
      durationOverrideMinutes: override.durationOverrideMinutes ? String(override.durationOverrideMinutes) : '',
      effectiveFrom: override.effectiveFrom ? override.effectiveFrom.split('T')[0] : '',
      effectiveTo: override.effectiveTo ? override.effectiveTo.split('T')[0] : '',
    });
    setIsOverrideModalOpen(true);
  };

  const handleSaveOverride = async (e) => {
    e.preventDefault();
    if (!editingOverrideId && !selectedBranchId) {
      toast.error('Please select a branch location');
      return;
    }

    const priceError = validatePrice(overrideForm.priceAmount, 'Override price');
    if (priceError) {
      toast.error(priceError);
      return;
    }

    const durationError = validateDuration(overrideForm.durationOverrideMinutes, {
      required: false,
      label: 'Duration override',
    });
    if (durationError) {
      toast.error(durationError);
      return;
    }

    const price = Number(overrideForm.priceAmount);

    try {
      if (editingOverrideId) {
        await updateOverrideMutation.mutateAsync({
          overrideId: editingOverrideId,
          dto: {
            priceAmount: price,
            durationOverrideMinutes: overrideForm.durationOverrideMinutes ? Number(overrideForm.durationOverrideMinutes) : null,
            effectiveFrom: overrideForm.effectiveFrom,
            effectiveTo: overrideForm.effectiveTo || null,
          },
        });
      } else {
        await createOverrideMutation.mutateAsync({
          branchId: selectedBranchId,
          priceAmount: price,
          durationOverrideMinutes: overrideForm.durationOverrideMinutes ? Number(overrideForm.durationOverrideMinutes) : null,
          effectiveFrom: overrideForm.effectiveFrom,
          effectiveTo: overrideForm.effectiveTo || null,
        });
      }
      setIsOverrideModalOpen(false);
    } catch {
      // Handled by mutation onError toast
    }
  };

  const handleDeleteOverrideConfirm = async () => {
    if (!deletingOverrideId) return;
    try {
      await deleteOverrideMutation.mutateAsync(deletingOverrideId);
      setDeletingOverrideId(null);
    } catch {
      // Handled by mutation onError toast
    }
  };

  // Bulk Price Handlers
  const handleGenerateBulkPreview = async () => {
    const bulkError = validateBulkPercentage(bulkPercent);
    if (bulkError) {
      toast.error(bulkError);
      return;
    }
    const pct = Number(bulkPercent);

    setIsGeneratingPreview(true);
    try {
      const res = await bulkAdjustMutation.mutateAsync({
        serviceIds: [serviceId],
        percentageChange: pct,
        effectiveFrom: bulkEffectiveFrom,
        previewOnly: true,
      });
      setBulkPreview(res);
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  const handleApplyBulkPrice = async () => {
    const bulkError = validateBulkPercentage(bulkPercent);
    if (bulkError) {
      toast.error(bulkError);
      return;
    }
    const pct = Number(bulkPercent);
    try {
      await bulkAdjustMutation.mutateAsync({
        serviceIds: [serviceId],
        percentageChange: pct,
        effectiveFrom: bulkEffectiveFrom,
        previewOnly: false,
      });
      setIsBulkModalOpen(false);
      setBulkPreview(null);
    } catch {
      // Handled by mutation onError toast
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
            Multi-Branch Pricing
          </span>
          <h3 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
            Branch Price & Duration Overrides
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Standard organization base price is <strong className="text-[var(--text-primary)]">₹{basePrice}</strong>. Branches can charge differing prices or offer scheduled future rate adjustments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setBulkPreview(null);
              setIsBulkModalOpen(true);
            }}
          >
            <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
            Bulk Adjust (+%)
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => handleOpenAddOverride()}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Override
          </Button>
        </div>
      </div>

      {/* Branch Pricing Table */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Branch Location</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Org Base Price</th>
                <th className="py-3 px-4">Effective Price</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Pricing Mode</th>
                <th className="py-3 px-4">Scheduled Change</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
              {branchSummaries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[var(--text-muted)]">
                    No branches configured in this organization.
                  </td>
                </tr>
              ) : (
                branchSummaries.map((summary) => {
                  const isActiveBranch = summary.branchId === currentBranch?.id;
                  return (
                    <tr
                      key={summary.branchId}
                      className={`transition-colors ${
                        isActiveBranch
                          ? 'bg-primary-500/5 hover:bg-primary-500/10'
                          : 'hover:bg-[var(--bg-app)]'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-bold text-[var(--text-primary)]">
                        <div className="flex items-center gap-1.5">
                          <span>{summary.branchName}</span>
                          {isActiveBranch && (
                            <Badge variant="primary" size="xs">
                              Active
                            </Badge>
                          )}
                        </div>
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">
                          {summary.branchCode}
                        </span>
                      </td>

                    <td className="py-3.5 px-4">
                      <Badge
                        variant={summary.branchStatus === 'active' ? 'success' : 'warning'}
                        size="xs"
                      >
                        {summary.branchStatus}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[var(--text-muted)]">
                      ₹{summary.basePriceAmount}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`text-sm font-black font-mono ${
                          summary.isOverridden
                            ? 'text-primary-500'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        ₹{summary.effectivePriceAmount}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-medium flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-primary-500" />
                      <span>{summary.effectiveDurationMinutes}m</span>
                    </td>

                    <td className="py-3.5 px-4">
                      {summary.isOverridden ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-500/10 text-primary-500 border border-primary-500/20">
                          Custom Override
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--bg-app)] text-[var(--text-muted)] border border-[var(--border-color)]">
                          Using Org Default
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {summary.futureOverride ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500">
                          <Calendar className="w-3 h-3" />
                          ₹{summary.futureOverride.priceAmount} on{' '}
                          {summary.futureOverride.effectiveFrom?.split('T')[0]}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {summary.isOverridden ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditOverride(summary)}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-primary-500 hover:bg-primary-500/10 transition-colors"
                              title="Edit override"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeletingOverrideId(summary.activeOverride?.id || summary.allOverrides[0]?.id)
                              }
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                              title="Remove override"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => handleOpenAddOverride(summary.branchId)}
                          >
                            Set Override
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>
      </div>

      {/* OVERRIDE MODAL */}
      <Modal
        isOpen={isOverrideModalOpen}
        onClose={() => setIsOverrideModalOpen(false)}
        title={editingOverrideId ? 'Edit Branch Price Override' : 'Create Branch Price Override'}
        size="md"
      >
        <form onSubmit={handleSaveOverride} className="space-y-4">
          {!editingOverrideId && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                Branch Location *
              </label>
              <CustomSelector
                options={branchSummaries.map((b) => ({ value: b.branchId, label: b.branchName }))}
                value={selectedBranchId}
                onChange={setSelectedBranchId}
                placeholder="Select Branch"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Override Price (₹) *"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              maxLength={11}
              value={overrideForm.priceAmount}
              onChange={(e) =>
                setOverrideForm((prev) => ({
                  ...prev,
                  priceAmount: sanitizeDecimalInput(e.target.value),
                }))
              }
              error={overrideForm.priceAmount ? validatePrice(overrideForm.priceAmount, 'Override price') : ''}
              required
            />

            <Input
              label="Duration Override (Mins)"
              type="text"
              inputMode="numeric"
              placeholder="Leave empty for base duration"
              maxLength={4}
              value={overrideForm.durationOverrideMinutes}
              onChange={(e) =>
                setOverrideForm((prev) => ({
                  ...prev,
                  durationOverrideMinutes: sanitizeIntegerInput(e.target.value),
                }))
              }
              error={validateDuration(overrideForm.durationOverrideMinutes, {
                required: false,
                label: 'Duration override',
              })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <DatePicker
              label="Effective From"
              value={overrideForm.effectiveFrom}
              onChange={(val) => setOverrideForm((prev) => ({ ...prev, effectiveFrom: val }))}
              required
              helperText="Scheduled pricing takes effect automatically"
            />

            <DatePicker
              label="Effective To (Optional)"
              value={overrideForm.effectiveTo}
              onChange={(val) => setOverrideForm((prev) => ({ ...prev, effectiveTo: val }))}
              helperText="Leave empty for ongoing"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsOverrideModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={createOverrideMutation.isPending || updateOverrideMutation.isPending}
            >
              Save Override
            </Button>
          </div>
        </form>
      </Modal>

      {/* BULK PRICE MODAL */}
      <Modal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title="Bulk Price Adjustment Preview"
        size="lg"
      >
        <div className="space-y-5">
          <div className="p-3 rounded-xl bg-primary-500/10 border border-primary-500/20 text-xs text-[var(--text-secondary)]">
            Apply a percentage price change across all branches for this service. A full preview is generated for your review before any pricing is committed.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Percentage Change (%)"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 5 for +5%, -10 for -10%"
              maxLength={8}
              value={bulkPercent}
              onChange={(e) => setBulkPercent(sanitizeSignedDecimalInput(e.target.value))}
              error={bulkPercent ? validateBulkPercentage(bulkPercent) : ''}
            />

            <DatePicker
              label="Effective From Date"
              value={bulkEffectiveFrom}
              onChange={(val) => setBulkEffectiveFrom(val)}
            />
          </div>

          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleGenerateBulkPreview}
              isLoading={isGeneratingPreview}
            >
              Calculate Preview
            </Button>
          </div>

          {bulkPreview && (
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Resulting Price Preview ({bulkPreview.totalItems} branches affected)
              </h4>

              <div className="max-h-60 overflow-y-auto rounded-xl border border-[var(--border-color)]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--bg-app)] text-[var(--text-muted)] border-b border-[var(--border-color)]">
                    <tr>
                      <th className="p-2.5">Branch</th>
                      <th className="p-2.5">Current Price</th>
                      <th className="p-2.5">New Price</th>
                      <th className="p-2.5">Difference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {bulkPreview.items.map((it, idx) => (
                      <tr key={idx} className="hover:bg-[var(--bg-app)]">
                        <td className="p-2.5 font-bold text-[var(--text-primary)]">
                          {it.branchName}
                        </td>
                        <td className="p-2.5 font-mono text-[var(--text-muted)]">
                          ₹{it.currentPrice}
                        </td>
                        <td className="p-2.5 font-mono font-bold text-emerald-500">
                          ₹{it.newPrice}
                        </td>
                        <td className="p-2.5 font-mono font-bold text-primary-500">
                          {it.difference > 0 ? `+₹${it.difference}` : `-₹${Math.abs(it.difference)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsBulkModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={!bulkPreview}
              isLoading={bulkAdjustMutation.isPending}
              onClick={handleApplyBulkPrice}
            >
              Confirm & Apply Bulk Prices
            </Button>
          </div>
        </div>
      </Modal>

      {/* DELETE CONFIRM DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deletingOverrideId)}
        onClose={() => setDeletingOverrideId(null)}
        onConfirm={handleDeleteOverrideConfirm}
        title="Remove Price Override"
        message="Are you sure you want to remove this branch price override? The branch will immediately revert to the organization base price."
        confirmText="Remove Override"
        variant="danger"
        isLoading={deleteOverrideMutation.isPending}
      />
    </div>
  );
};
