import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Store,
  AlertTriangle,
  Info,
  CheckCircle2,
  Users,
  Layers,
  ArrowUpDown,
} from 'lucide-react';
import { Badge } from '../../../components/shared/Badge';
import { Tooltip } from '../../../components/shared/Tooltip';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog';
import { CharCount } from '../../../components/shared/CharCount';
import { renderCategoryIcon } from '../../../components/shared/IconPicker';
import { useBranch } from '../../branch/context/BranchContext';
import { useUpdateBranchSettings } from '../hooks/useServiceCategories';
import { toast } from '../../../components/shared/Toast';

export const BranchAvailabilityTab = ({
  categories = [],
  organizationId,
}) => {
  const { currentBranch, branches } = useBranch();
  const updateSettingsMutation = useUpdateBranchSettings({ organizationId });

  const [impactWarning, setImpactWarning] = useState(null);
  const [editingOrderCat, setEditingOrderCat] = useState(null);
  const [orderInput, setOrderInput] = useState('');

  const activeBranchId = currentBranch?.id || branches?.[0]?.id;
  const activeBranchName = currentBranch?.name || branches?.[0]?.name || 'Current Branch';

  const handleToggleVisibility = async (cat) => {
    if (!activeBranchId) {
      toast.error('Please select an active branch first');
      return;
    }

    const nextVisible = !cat.branchSettings.isVisible;

    try {
      const res = await updateSettingsMutation.mutateAsync({
        categoryId: cat.id,
        branchId: activeBranchId,
        data: { isVisible: nextVisible },
      });

      // If backend returned active staff assignment warning, show alert modal
      if (res?.warning) {
        setImpactWarning(res.warning);
      }
    } catch (err) {}
  };

  const handleSaveOrderOverride = async (cat) => {
    if (!activeBranchId) return;

    const parsed = parseInt(orderInput, 10);
    const branchDisplayOrder = isNaN(parsed) ? null : parsed;

    try {
      await updateSettingsMutation.mutateAsync({
        categoryId: cat.id,
        branchId: activeBranchId,
        data: { branchDisplayOrder },
      });
      setEditingOrderCat(null);
    } catch (err) {}
  };

  return (
    <div className="space-y-4">
      {/* Branch Context Info Header */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-500 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[var(--text-primary)]">
                Branch Menu Availability
              </span>
              <Badge variant="primary" size="small">
                {activeBranchName}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Categories are visible at all branches by default. Toggle eye icon to hide entire categories at {activeBranchName}.
            </p>
          </div>
        </div>
      </div>

      {/* Impact Warning Banner (if triggered) */}
      {impactWarning && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-200 space-y-2 animate-fadeIn">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              Active Staff Assignment Warning
            </div>
            <button
              type="button"
              onClick={() => setImpactWarning(null)}
              className="text-xs text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <p className="text-xs leading-relaxed">
            {impactWarning.message}
          </p>
          {impactWarning.affectedStaff?.length > 0 && (
            <div className="mt-2 pt-2 border-t border-amber-500/20 text-xs">
              <span className="font-semibold text-amber-800 dark:text-amber-300">Affected Stylists: </span>
              {impactWarning.affectedStaff.map((s) => s.name).join(', ')}
            </div>
          )}
        </div>
      )}

      {/* Category Rows with Branch Visibility Controls */}
      <div className="space-y-2">
        {categories.map((cat) => {
          const isVisibleAtBranch = cat.branchSettings.isVisible;
          const isInherited = cat.branchSettings.isInherited;
          const hasBranchOrder = cat.branchSettings.branchDisplayOrder !== null;

          return (
            <div
              key={cat.id}
              className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                isVisibleAtBranch
                  ? 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--border-hover)] shadow-xs'
                  : 'bg-[var(--bg-surface)] border-[var(--border-color)]/60 opacity-60'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Category Icon */}
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    isVisibleAtBranch
                      ? 'bg-primary-500/10 border-primary-500/20 text-primary-500'
                      : 'bg-[var(--bg-surface)] border-[var(--border-color)] text-[var(--text-muted)]'
                  }`}
                >
                  {renderCategoryIcon(cat.iconKey, 'w-5 h-5')}
                </div>

                {/* Category Details */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-sm font-bold truncate ${
                        isVisibleAtBranch ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] line-through'
                      }`}
                    >
                      {cat.name}
                    </span>
                    <code className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                      {cat.slug}
                    </code>

                    {/* Inheritance / Override Status Badges */}
                    {isInherited ? (
                      <span className="text-[10px] font-medium text-[var(--text-muted)] px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-color)]">
                        Default (Inherited)
                      </span>
                    ) : isVisibleAtBranch ? (
                      <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                        Custom Override: Visible
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30">
                        Hidden at this branch
                      </span>
                    )}

                    {hasBranchOrder && (
                      <span className="text-[10px] font-medium text-primary-600 dark:text-primary-400 px-2 py-0.5 rounded-full bg-primary-500/10 border border-primary-500/30">
                        Branch Rank #{cat.branchSettings.branchDisplayOrder}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mt-0.5">
                    <span>{cat.servicesCount} service{cat.servicesCount === 1 ? '' : 's'}</span>
                    {cat.children?.length > 0 && (
                      <span>• {cat.children.length} subcategories</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2.5 shrink-0">
                {/* Branch Order Override Edit */}
                {editingOrderCat === cat.id ? (
                  <div className="flex flex-col gap-1 p-2 rounded-xl bg-[var(--bg-surface)] border border-primary-500 shadow-sm animate-fadeIn">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-[var(--text-muted)] font-mono">Rank:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={4}
                        value={orderInput}
                        onChange={(e) => {
                          // Strict validation: accept digits only
                          const numericOnly = e.target.value.replace(/[^0-9]/g, '');
                          setOrderInput(numericOnly);
                        }}
                        placeholder="e.g. 1"
                        className="w-16 px-2 py-1 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-[var(--text-primary)] focus:border-primary-500 focus:outline-none font-mono text-center"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveOrderOverride(cat)}
                        className="text-xs px-2.5 py-1 rounded-lg bg-primary-500 text-white font-medium hover:bg-primary-600 cursor-pointer shadow-xs transition"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingOrderCat(null)}
                        className="text-xs px-1.5 py-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] px-0.5">
                      <span>Digits only</span>
                      <CharCount current={orderInput} max={4} />
                    </div>
                  </div>
                ) : (
                  <Tooltip content="Set localized display order rank for this branch">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOrderCat(cat.id);
                        setOrderInput(
                          cat.branchSettings.branchDisplayOrder !== null
                            ? String(cat.branchSettings.branchDisplayOrder)
                            : '',
                        );
                      }}
                      className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
                    >
                      <ArrowUpDown className="w-4 h-4" />
                    </button>
                  </Tooltip>
                )}

                {/* Eye / Eye-Slash Visibility Toggle */}
                <Tooltip
                  content={
                    isVisibleAtBranch
                      ? `Click to hide "${cat.name}" at ${activeBranchName}`
                      : `Click to show "${cat.name}" at ${activeBranchName}`
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(cat)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isVisibleAtBranch
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-500'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-500 hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-500'
                    }`}
                  >
                    {isVisibleAtBranch ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                </Tooltip>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BranchAvailabilityTab;
