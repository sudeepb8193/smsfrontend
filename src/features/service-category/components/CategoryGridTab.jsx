import React, { useState } from 'react';
import {
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  Image as ImageIcon,
  Sparkles,
  Scissors,
  Layers,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { Toggle } from '../../../components/shared/Toggle';
import { Tooltip } from '../../../components/shared/Tooltip';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog';
import { HasPermission } from '../../../components/shared/HasPermission';
import { renderCategoryIcon } from '../../../components/shared/IconPicker';
import {
  useUpdateCategoryStatus,
  useDeleteCategory,
} from '../hooks/useServiceCategories';

export const CategoryGridTab = ({
  categories = [],
  organizationId,
  onEditCategory,
  onAddSubcategory,
  onManageMedia,
  onViewServices,
}) => {
  const statusMutation = useUpdateCategoryStatus({ organizationId });
  const deleteMutation = useDeleteCategory({ organizationId });

  const [deletingCategory, setDeletingCategory] = useState(null);

  const handleStatusToggle = async (cat) => {
    const nextStatus = cat.status === 'active' ? 'inactive' : 'active';
    try {
      await statusMutation.mutateAsync({ id: cat.id, status: nextStatus });
    } catch (e) {}
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCategory) return;
    try {
      await deleteMutation.mutateAsync(deletingCategory.id);
      setDeletingCategory(null);
    } catch (err) {}
  };

  return (
    <div className="space-y-4">
      {/* Category Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
        {categories.map((cat) => {
          const hasChildren = Array.isArray(cat.children) && cat.children.length > 0;
          const isInactive = cat.status === 'inactive';
          const isBranchHidden = !cat.branchSettings?.isVisible;
          const thumbnail = cat.media?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl;

          return (
            <div
              key={cat.id}
              className={`rounded-2xl border bg-[var(--bg-card)] transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md hover:border-[var(--border-hover)] ${
                isInactive ? 'opacity-65 border-dashed border-[var(--border-color)]' : 'border-[var(--border-color)]'
              }`}
            >
              {/* Card Header & Content */}
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Top Row: Icon, Titles & Status Badges */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Category Icon / Thumbnail */}
                    <div className="w-11 h-11 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-500 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                      {thumbnail ? (
                        <img
                          src={thumbnail}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        renderCategoryIcon(cat.iconKey, 'w-5 h-5')
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {cat.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <code className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                          {cat.slug}
                        </code>
                      </div>
                    </div>
                  </div>

                  {/* Status Toggle */}
                  <div className="shrink-0 pt-0.5">
                    <HasPermission permission="service_categories.deactivate">
                      <Tooltip content={cat.status === 'active' ? 'Active globally' : 'Inactive globally'}>
                        <Toggle
                          checked={cat.status === 'active'}
                          onChange={() => handleStatusToggle(cat)}
                        />
                      </Tooltip>
                    </HasPermission>
                  </div>
                </div>

                {/* Status Badges Row */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {cat.status === 'inactive' && (
                    <Badge variant="warning" size="small">
                      Inactive Globally
                    </Badge>
                  )}
                  {isBranchHidden && (
                    <Badge variant="danger" size="small">
                      Hidden at Branch
                    </Badge>
                  )}
                  {cat.branchSettings?.branchDisplayOrder !== null && cat.branchSettings?.branchDisplayOrder !== undefined && (
                    <Badge variant="neutral" size="small">
                      Rank #{cat.branchSettings.branchDisplayOrder}
                    </Badge>
                  )}
                </div>

                {/* Description */}
                {cat.description ? (
                  <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]/60 italic">
                    No description provided
                  </p>
                )}

                {/* Subcategories Section */}
                <div className="pt-2 border-t border-[var(--border-color)] space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                    <span className="flex items-center gap-1">
                      <FolderTree className="w-3.5 h-3.5 text-primary-500" />
                      Subcategories ({cat.children?.length || 0})
                    </span>
                    <HasPermission permission="service_categories.create">
                      <button
                        type="button"
                        onClick={() => onAddSubcategory(cat)}
                        className="text-primary-500 hover:text-primary-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer font-medium"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </HasPermission>
                  </div>

                  {hasChildren ? (
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {cat.children.map((sub) => (
                        <span
                          key={sub.id}
                          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-secondary)]"
                          title={`${sub.name} (${sub.servicesCount} services)`}
                        >
                          <span className="truncate max-w-[120px]">{sub.name}</span>
                          <span className="text-[10px] text-[var(--text-muted)] font-mono">
                            ({sub.servicesCount})
                          </span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[var(--text-muted)]/70 italic">
                      Direct services attached to this category
                    </p>
                  )}
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="px-4 py-3 bg-[var(--bg-surface)] border-t border-[var(--border-color)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onViewServices && onViewServices(cat)}
                  className="text-xs font-semibold text-[var(--text-secondary)] hover:text-primary-500 transition cursor-pointer flex items-center gap-1.5"
                  title="Click to view services in this category"
                >
                  <Scissors className="w-3.5 h-3.5 text-primary-500" />
                  <span>{cat.servicesCount} service{cat.servicesCount === 1 ? '' : 's'}</span>
                </button>

                <div className="flex items-center gap-1">
                  {/* Manage Portal Media */}
                  <Tooltip content="Portal Media & Presentation">
                    <button
                      type="button"
                      onClick={() => onManageMedia(cat)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>
                  </Tooltip>

                  {/* Edit Category */}
                  <HasPermission permission="service_categories.update">
                    <Tooltip content="Edit category">
                      <button
                        type="button"
                        onClick={() => onEditCategory(cat)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </Tooltip>
                  </HasPermission>

                  {/* Delete Category */}
                  <HasPermission permission="service_categories.delete">
                    <Tooltip content="Delete category">
                      <button
                        type="button"
                        onClick={() => setDeletingCategory(cat)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Tooltip>
                  </HasPermission>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Safeguard Confirmation Dialog */}
      {deletingCategory && (
        <ConfirmDialog
          isOpen={Boolean(deletingCategory)}
          onClose={() => setDeletingCategory(null)}
          onConfirm={handleDeleteConfirm}
          title={`Delete Category "${deletingCategory.name}"?`}
          message={
            deletingCategory.servicesCount > 0
              ? `Cannot delete this category because ${deletingCategory.servicesCount} service(s) are attached to it. Please deactivate the category or reassign its services instead.`
              : deletingCategory.children?.length > 0
              ? `Cannot delete this category because it has ${deletingCategory.children.length} subcategory(ies). Please delete or reassign subcategories first.`
              : `Are you sure you want to delete "${deletingCategory.name}"? This action cannot be undone.`
          }
          confirmText={
            deletingCategory.servicesCount > 0 || deletingCategory.children?.length > 0
              ? 'Dismiss'
              : 'Delete Category'
          }
          confirmVariant={
            deletingCategory.servicesCount > 0 || deletingCategory.children?.length > 0
              ? 'ghost'
              : 'danger'
          }
        />
      )}
    </div>
  );
};

export default CategoryGridTab;
