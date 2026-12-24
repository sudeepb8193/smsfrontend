import React, { useState } from 'react';
import {
  GripVertical,
  ChevronDown,
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Image,
  Eye,
  EyeOff,
  AlertTriangle,
  FolderTree,
  Scissors,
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
  useReorderCategories,
} from '../hooks/useServiceCategories';
import { toast } from '../../../components/shared/Toast';

export const CategoryHierarchyTab = ({
  categories = [],
  organizationId,
  onEditCategory,
  onAddSubcategory,
  onManageMedia,
  onViewServices,
}) => {
  const statusMutation = useUpdateCategoryStatus({ organizationId });
  const deleteMutation = useDeleteCategory({ organizationId });
  const reorderMutation = useReorderCategories({ organizationId });

  const [expandedIds, setExpandedIds] = useState(() => {
    // Expand all top-level categories by default
    return new Set(categories.map((c) => c.id));
  });

  const [deletingCategory, setDeletingCategory] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [draggedOverId, setDraggedOverId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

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
    } catch (err) {
      // Error handled by hook toast
    }
  };

  // Drag and drop handlers for top-level categories
  const handleDragStart = (e, id) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, id) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedOverId !== id) {
      setDraggedOverId(id);
    }
  };

  const handleDrop = async (e, targetId) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDraggedOverId(null);
      return;
    }

    const items = [...categories];
    const sourceIndex = items.findIndex((i) => i.id === draggedId);
    const targetIndex = items.findIndex((i) => i.id === targetId);

    if (sourceIndex === -1 || targetIndex === -1) return;

    // Preserve global displayOrder slots across paginated views
    const existingOrders = items.map((c) => Number(c.displayOrder) || 0);
    const sortedSlots = [...existingOrders].sort((a, b) => a - b);
    const hasUniqueSlots = new Set(sortedSlots).size === sortedSlots.length;

    // Splice and reorder
    const [moved] = items.splice(sourceIndex, 1);
    items.splice(targetIndex, 0, moved);

    const reorderedPayload = items.map((cat, idx) => ({
      id: cat.id,
      displayOrder: hasUniqueSlots ? sortedSlots[idx] : idx + 1,
    }));

    try {
      await reorderMutation.mutateAsync(reorderedPayload);
    } catch (err) {}

    setDraggedId(null);
    setDraggedOverId(null);
  };

  return (
    <div className="space-y-3">
      {/* Category Tree Cards */}
      <div className="space-y-2.5">
        {categories.map((cat, index) => {
          const isExpanded = expandedIds.has(cat.id);
          const hasChildren = cat.children && cat.children.length > 0;
          const isDragging = draggedId === cat.id;
          const isDragOver = draggedOverId === cat.id;

          return (
            <div
              key={cat.id}
              draggable
              onDragStart={(e) => handleDragStart(e, cat.id)}
              onDragOver={(e) => handleDragOver(e, cat.id)}
              onDrop={(e) => handleDrop(e, cat.id)}
              className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                isDragging
                  ? 'opacity-40 scale-[0.99] border-primary-500/60'
                  : isDragOver
                  ? 'border-primary-500 bg-primary-500/5'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--border-hover)] shadow-xs'
              }`}
            >
              {/* Parent Category Card Header */}
              <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Drag Handle */}
                  <Tooltip content="Drag to reorder global hierarchy">
                    <button
                      type="button"
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing p-1 rounded-md hover:bg-[var(--bg-surface)] transition"
                    >
                      <GripVertical className="w-4 h-4" />
                    </button>
                  </Tooltip>

                  {/* Expand / Collapse Chevron */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(cat.id)}
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--bg-surface)] transition cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>

                  {/* Icon */}
                  <div className="w-9 h-9 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-500 flex items-center justify-center shrink-0">
                    {renderCategoryIcon(cat.iconKey, 'w-5 h-5')}
                  </div>

                  {/* Name, Slug, Description */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {cat.name}
                      </span>
                      <code className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                        {cat.slug}
                      </code>
                      {cat.status === 'inactive' && (
                        <Badge variant="warning" size="small">
                          Inactive Globally
                        </Badge>
                      )}
                      {!cat.branchSettings.isVisible && (
                        <Badge variant="danger" size="small">
                          Hidden at Branch
                        </Badge>
                      )}
                    </div>
                    {cat.description && (
                      <p className="text-xs text-[var(--text-muted)] truncate mt-0.5 max-w-md">
                        {cat.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Metadata & Actions */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  {/* Service Count Badge (Clickable to view services) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewServices && onViewServices(cat);
                    }}
                    className="text-xs font-medium text-[var(--text-secondary)] hover:text-primary-500 hover:border-primary-500/40 px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-color)] transition cursor-pointer hidden sm:inline-flex items-center gap-1.5"
                    title="Click to view services in this category"
                  >
                    <Scissors className="w-3 h-3 text-primary-500" />
                    <span>{cat.servicesCount} service{cat.servicesCount === 1 ? '' : 's'}</span>
                  </button>

                  {/* Subcategories Count Badge */}
                  {hasChildren && (
                    <span className="text-xs font-medium text-primary-600 dark:text-primary-400 px-2.5 py-0.5 rounded-full bg-primary-500/10 border border-primary-500/20 hidden md:inline-block">
                      {cat.children.length} subcategory{cat.children.length === 1 ? '' : 'ies'}
                    </span>
                  )}

                  {/* Status Toggle */}
                  <HasPermission permission="service_categories.deactivate">
                    <div className="flex items-center gap-1.5">
                      <Toggle
                        checked={cat.status === 'active'}
                        onChange={() => handleStatusToggle(cat)}
                      />
                    </div>
                  </HasPermission>

                  {/* Add Subcategory Button */}
                  <HasPermission permission="service_categories.create">
                    <Tooltip content="Add subcategory under this category">
                      <button
                        type="button"
                        onClick={() => onAddSubcategory(cat)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-primary-500 hover:bg-primary-500/10 transition cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </Tooltip>
                  </HasPermission>

                  {/* Manage Portal Media */}
                  <Tooltip content="Manage media & portal appearance">
                    <button
                      type="button"
                      onClick={() => onManageMedia(cat)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
                    >
                      <Image className="w-4 h-4" />
                    </button>
                  </Tooltip>

                  {/* Edit Category */}
                  <HasPermission permission="service_categories.update">
                    <Tooltip content="Edit category">
                      <button
                        type="button"
                        onClick={() => onEditCategory(cat)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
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

              {/* Subcategories & Services Accordion */}
              {isExpanded && (
                <div className="bg-[var(--bg-app)]/50 border-t border-[var(--border-color)] px-4 py-3 space-y-2.5">
                  {/* Child Subcategories */}
                  {hasChildren && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider pl-1">
                        Subcategories ({cat.children.length})
                      </div>
                      {cat.children.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-hover)] transition"
                        >
                          <div className="flex items-center gap-3 min-w-0 pl-4 relative">
                            {/* Curved Tree Connector Guide */}
                            <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-l-2 border-b-2 border-[var(--border-color)] rounded-bl-lg pointer-events-none" />

                            {/* Icon */}
                            <div className="w-7 h-7 rounded-lg bg-primary-500/10 border border-primary-500/20 text-primary-500 flex items-center justify-center shrink-0">
                              {renderCategoryIcon(sub.iconKey, 'w-3.5 h-3.5')}
                            </div>

                            {/* Title & Slug */}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                  {sub.name}
                                </span>
                                <code className="text-[10px] px-1 rounded bg-[var(--bg-app)] border border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                                  {sub.slug}
                                </code>
                                {sub.status === 'inactive' && (
                                  <Badge variant="warning" size="small">
                                    Inactive
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right Subcategory Actions */}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onViewServices && onViewServices(sub);
                              }}
                              className="text-[11px] text-[var(--text-secondary)] hover:text-primary-500 hover:border-primary-500/40 px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-color)] transition cursor-pointer flex items-center gap-1"
                              title="Click to view services"
                            >
                              <Scissors className="w-2.5 h-2.5 text-primary-500" />
                              <span>{sub.servicesCount} service{sub.servicesCount === 1 ? '' : 's'}</span>
                            </button>

                            <HasPermission permission="service_categories.deactivate">
                              <Toggle
                                checked={sub.status === 'active'}
                                onChange={() => handleStatusToggle(sub)}
                              />
                            </HasPermission>

                            <Tooltip content="Edit subcategory">
                              <button
                                type="button"
                                onClick={() => onEditCategory(sub)}
                                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </Tooltip>

                            <Tooltip content="Delete subcategory">
                              <button
                                type="button"
                                onClick={() => setDeletingCategory(sub)}
                                className="p-1 rounded text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </Tooltip>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Direct Services List */}
                  {cat.services && cat.services.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider pl-1 flex items-center justify-between">
                        <span>Direct Services ({cat.services.length})</span>
                        <button
                          type="button"
                          onClick={() => onViewServices && onViewServices(cat)}
                          className="text-primary-500 hover:underline capitalize text-[10px] cursor-pointer"
                        >
                          View Full Details &rarr;
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {cat.services.map((srv) => (
                          <div
                            key={srv.id}
                            onClick={() => onViewServices && onViewServices(cat)}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-primary-500/40 text-xs transition cursor-pointer"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-6 h-6 rounded-md bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0">
                                <Scissors className="w-3 h-3" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-[var(--text-primary)] truncate">
                                  {srv.name}
                                </div>
                                <div className="text-[10px] text-[var(--text-muted)]">
                                  {srv.baseDurationMinutes} mins
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono font-semibold text-[var(--text-primary)] text-[11px]">
                                ₹{Number(srv.basePriceAmount || 0).toLocaleString('en-IN')}
                              </div>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-medium">
                                {srv.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {!hasChildren && (!cat.services || cat.services.length === 0) && (
                    <div className="text-center py-4 text-xs text-[var(--text-muted)] italic">
                      No subcategories or services assigned to this category yet.
                    </div>
                  )}
                </div>
              )}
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

export default CategoryHierarchyTab;
