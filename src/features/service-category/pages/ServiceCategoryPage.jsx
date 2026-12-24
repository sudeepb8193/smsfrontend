import React, { useState, useMemo, useEffect } from 'react';
import {
  FolderTree,
  Plus,
  Search,
  Filter,
  Layers,
  Sparkles,
  Store,
  RefreshCw,
  HelpCircle,
  Scissors,
  List,
  LayoutGrid,
} from 'lucide-react';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { SearchInput } from '../../../components/shared/SearchInput';
import { Skeleton } from '../../../components/shared/Skeleton';
import { EmptyState } from '../../../components/shared/EmptyState';
import { Pagination } from '../../../components/shared/Pagination';
import { ViewToggle } from '../../../components/shared/ViewToggle';
import { HasPermission } from '../../../components/shared/HasPermission';
import { CategoryHierarchyTab } from '../components/CategoryHierarchyTab';
import { CategoryGridTab } from '../components/CategoryGridTab';
import { BranchAvailabilityTab } from '../components/BranchAvailabilityTab';
import { PortalAppearanceTab } from '../components/PortalAppearanceTab';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { CategoryServicesModal } from '../components/CategoryServicesModal';
import { useCategoryTree, useServiceCategories } from '../hooks/useServiceCategories';
import { useBranch } from '../../branch/context/BranchContext';
import { useOrganisation } from '../../organisation/context/OrganisationContext';
import { useAuth } from '../../../hooks/useAuth';

export const ServiceCategoryPage = () => {
  const { user } = useAuth();
  const { selectedOrganisation, isSuperAdmin } = useOrganisation();
  const { currentBranch, branches } = useBranch();

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganisation?.id || localStorage.getItem('sms_active_organization_id')
    : user?.organizationId;

  const activeBranchId = currentBranch?.id || branches?.[0]?.id;

  const [activeTab, setActiveTab] = useState('hierarchy');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('sms_service_categories_view_mode') || 'list');

  // Modal control states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [parentForSubcategory, setParentForSubcategory] = useState(null);
  const [mediaTargetCategory, setMediaTargetCategory] = useState(null);
  const [servicesModalCategory, setServicesModalCategory] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const [prevScope, setPrevScope] = useState({ effectiveOrgId, activeBranchId });
  if (
    prevScope.effectiveOrgId !== effectiveOrgId ||
    prevScope.activeBranchId !== activeBranchId
  ) {
    setPrevScope({ effectiveOrgId, activeBranchId });
    setPage(1);
  }

  // Paginated TanStack Query for Category Tree (default 10 items per page, backend filters)
  const {
    data: treeResponse,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useCategoryTree({
    organizationId: effectiveOrgId,
    branchId: activeBranchId,
    includeInactive: true,
    status: statusFilter,
    search: debouncedSearch,
    page,
    limit,
    enabled: Boolean(effectiveOrgId),
  });

  // Full list query for Portal Appearance & Parent Category picker selectors
  const { data: allCategories = [] } = useServiceCategories({
    organizationId: effectiveOrgId,
    branchId: activeBranchId,
    includeInactive: true,
    limit: 100,
    enabled: Boolean(effectiveOrgId) && (activeTab === 'portal-appearance' || isFormModalOpen),
  });

  const categories = useMemo(() => treeResponse?.items ?? [], [treeResponse?.items]);
  const meta = treeResponse?.meta || {
    total: categories.length,
    page,
    limit,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  const filteredCategories = categories;

  // Top-level categories for subcategory parent picker & badge
  const topLevelCategories = useMemo(() => {
    const source = allCategories.length > 0 ? allCategories : categories;
    return source.filter((c) => !c.parentCategoryId);
  }, [allCategories, categories]);

  const tabs = [
    {
      id: 'hierarchy',
      label: 'Category Hierarchy',
      icon: FolderTree,
      badge: meta.total ?? topLevelCategories.length,
    },
    {
      id: 'branch-availability',
      label: 'Branch Availability',
      icon: Store,
    },
    {
      id: 'portal-appearance',
      label: 'Portal Appearance',
      icon: Sparkles,
    },
  ];

  const handleOpenCreateModal = () => {
    setEditingCategory(null);
    setParentForSubcategory(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (cat) => {
    setEditingCategory(cat);
    setParentForSubcategory(null);
    setIsFormModalOpen(true);
  };

  const handleOpenAddSubcategory = (parentCat) => {
    setEditingCategory(null);
    setParentForSubcategory(parentCat);
    setIsFormModalOpen(true);
  };

  const handleManageMedia = (cat) => {
    setMediaTargetCategory(cat);
    setActiveTab('portal-appearance');
  };

  return (
    <div className="space-y-3.5 pb-8">
      {/* Navigation Tabs directly below topbar (Fixed / Sticky directly under Topbar, 0 Gap) */}
      <div className="sticky top-0 z-30 -mx-3.5 sm:-mx-4 lg:-mx-5 px-3.5 sm:px-4 lg:px-5 bg-[var(--mf-surface,var(--bg-surface))] border-b border-[var(--mf-border,var(--border-color))] shadow-2xs transition-colors">
        <UnderlineTabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={(tabId) => setActiveTab(tabId)}
          showBorder={false}
        />
      </div>

      {/* Workspace Header below tabs with comfortable breathing room */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 sm:pt-3.5 pb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
              <Scissors className="text-primary-500 w-6 h-6 shrink-0" />
              Service Category Management
            </h1>
            {currentBranch?.name && (
              <Badge variant="primary" size="small" className="font-semibold">
                {currentBranch.name}
              </Badge>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Organize service taxonomy, multi-branch availability, and customer portal merchandising.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            className="p-2 border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            title="Refresh Category Tree"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>

          <HasPermission permission="service_categories.create">
            <Button
              variant="primary"
              onClick={handleOpenCreateModal}
              className="flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>New Category</span>
            </Button>
          </HasPermission>
        </div>
      </div>

      {/* Search & Filter Bar (Shown for Hierarchy and Branch tabs) */}
      {activeTab !== 'portal-appearance' && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="w-full sm:w-80">
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search categories or slugs..."
            />
          </div>

          <div className="flex items-center gap-2.5 justify-between sm:justify-end">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs text-[var(--text-muted)] font-medium mr-1">Status:</span>
              {['all', 'active', 'inactive'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-primary-500/15 text-primary-600 dark:text-primary-400 border border-primary-500/30'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-color)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {activeTab === 'hierarchy' && (
              <div className="shrink-0 ml-auto sm:ml-2">
                <ViewToggle
                  view={viewMode}
                  value={viewMode}
                  onChange={(mode) => {
                    setViewMode(mode);
                    localStorage.setItem('sms_service_categories_view_mode', mode);
                  }}
                  options={[
                    { id: 'list', label: 'List', icon: List, title: 'Hierarchy Tree List View' },
                    { id: 'grid', label: 'Grid', icon: LayoutGrid, title: 'Category Cards Grid View' },
                  ]}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 1: Category Hierarchy Tree */}
      {activeTab === 'hierarchy' && (
        <div className="pt-2">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : isError ? (
            <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-center space-y-3">
              <p className="text-sm font-semibold">Failed to load service categories</p>
              <p className="text-xs text-rose-400/80">{error?.message || 'Network error occurred'}</p>
              <Button variant="secondary" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : filteredCategories.length === 0 ? (
            <EmptyState
              icon={Scissors}
              title={searchTerm ? 'No matching categories found' : 'No service categories created yet'}
              description={
                searchTerm
                  ? `No categories match "${searchTerm}". Try another search term or clear the filter.`
                  : 'Establish top-level categories (e.g. Hair, Skin, Nails) to structure your service menu.'
              }
              action={
                searchTerm ? (
                  <Button variant="ghost" onClick={() => setSearchTerm('')}>
                    Clear Search
                  </Button>
                ) : (
                  <HasPermission permission="service_categories.create">
                    <Button variant="primary" onClick={handleOpenCreateModal}>
                      Create First Category
                    </Button>
                  </HasPermission>
                )
              }
            />
          ) : viewMode === 'grid' ? (
            <CategoryGridTab
              categories={filteredCategories}
              organizationId={effectiveOrgId}
              onEditCategory={handleOpenEditModal}
              onAddSubcategory={handleOpenAddSubcategory}
              onManageMedia={handleManageMedia}
              onViewServices={setServicesModalCategory}
            />
          ) : (
            <CategoryHierarchyTab
              categories={filteredCategories}
              organizationId={effectiveOrgId}
              onEditCategory={handleOpenEditModal}
              onAddSubcategory={handleOpenAddSubcategory}
              onManageMedia={handleManageMedia}
              onViewServices={setServicesModalCategory}
            />
          )}
        </div>
      )}

      {/* Tab 2: Branch Availability */}
      {activeTab === 'branch-availability' && (
        <div>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : (
            <BranchAvailabilityTab
              categories={filteredCategories}
              organizationId={effectiveOrgId}
            />
          )}
        </div>
      )}

      {/* Backend Pagination Controls */}
      {activeTab !== 'portal-appearance' && meta.total > 0 && !isLoading && (
        <div className="pt-2">
          <Pagination
            currentPage={page}
            totalPages={meta.totalPages || 1}
            totalItems={meta.total}
            pageSize={limit}
            onPageChange={(nextPage) => setPage(nextPage)}
            onPageSizeChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      )}

      {/* Tab 3: Portal Appearance */}
      {activeTab === 'portal-appearance' && (
        <PortalAppearanceTab
          categories={allCategories.length > 0 ? allCategories : categories}
          organizationId={effectiveOrgId}
          selectedCategory={mediaTargetCategory}
        />
      )}

      {/* Create / Edit Category Modal */}
      {isFormModalOpen && (
        <CategoryFormModal
          isOpen={isFormModalOpen}
          onClose={() => {
            setIsFormModalOpen(false);
            setEditingCategory(null);
            setParentForSubcategory(null);
          }}
          category={editingCategory}
          parentCategory={parentForSubcategory}
          topLevelCategories={topLevelCategories}
          organizationId={effectiveOrgId}
        />
      )}
      {/* View Services Modal */}
      {servicesModalCategory && (
        <CategoryServicesModal
          isOpen={Boolean(servicesModalCategory)}
          onClose={() => setServicesModalCategory(null)}
          category={servicesModalCategory}
          branchName={currentBranch?.name}
        />
      )}
    </div>
  );
};

export default ServiceCategoryPage;
