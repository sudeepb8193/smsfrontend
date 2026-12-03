import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Scissors,
  Plus,
  Search,
  RotateCcw,
  Clock,
  DollarSign,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { Badge } from '../../../components/shared/Badge';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { Pagination } from '../../../components/shared/Pagination';
import { Skeleton } from '../../../components/shared/Skeleton';
import { EmptyState } from '../../../components/shared/EmptyState';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog';
import { ViewToggle } from '../../../components/shared/ViewToggle';
import { ServiceActionMenu } from '../components/ServiceActionMenu';
import { QuickEditPriceModal } from '../components/QuickEditPriceModal';
import { QuickEditStatusModal } from '../components/QuickEditStatusModal';
import {
  useServicesList,
  useQuickEditPrice,
  useQuickEditStatus,
  useDeleteService,
} from '../hooks/useServices';
import { useServiceCategories } from '../../service-category/hooks/useServiceCategories';
import { useBranch } from '../../branch/context/BranchContext';
import { useAuth } from '../../../hooks/useAuth';

export const ServiceListPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const organizationId = user?.organizationId;
  const { currentBranch } = useBranch();

  const [searchParams, setSearchParams] = useSearchParams();

  // View mode toggle ('list' | 'grid')
  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('sms_services_view_mode') || 'list',
  );

  // Scoped directly to the branch selected in the top bar
  const effectiveBranchId = currentBranch?.id || '';

  // Filters from URL searchParams
  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('categoryId') || '';
  const status = searchParams.get('status') || '';
  const onlineBookingEnabled = searchParams.get('onlineBooking') || '';
  const page = Number(searchParams.get('page') || 1);
  const defaultLimit = viewMode === 'grid' ? 12 : 10;
  const limit = Number(searchParams.get('limit') || defaultLimit);

  // Query service categories for filter dropdown
  const { data: categoryData } = useServiceCategories({ organizationId });
  const categories = categoryData?.items || categoryData || [];

  // Query services scoped to active branch
  const queryParams = {
    search,
    categoryId: categoryId || undefined,
    branchId: effectiveBranchId || undefined,
    status: status || undefined,
    onlineBookingEnabled:
      onlineBookingEnabled === 'true'
        ? true
        : onlineBookingEnabled === 'false'
        ? false
        : undefined,
    page,
    limit,
  };

  const { data, isLoading } = useServicesList(queryParams, organizationId);
  const services = data?.items || [];
  const pagination = data?.pagination || { total: 0, page: 1, limit, totalPages: 1 };

  // Mutations
  const quickPriceMutation = useQuickEditPrice({
    organizationId,
    onSuccess: () => setQuickPriceService(null),
  });
  const quickStatusMutation = useQuickEditStatus({
    organizationId,
    onSuccess: () => setQuickStatusService(null),
  });
  const deleteMutation = useDeleteService({
    organizationId,
    onSuccess: () => setDeletingServiceId(null),
  });

  // Modals state
  const [quickPriceService, setQuickPriceService] = useState(null);
  const [quickStatusService, setQuickStatusService] = useState(null);
  const [deletingServiceId, setDeletingServiceId] = useState(null);

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val !== undefined && val !== null && val !== '') {
      next.set(key, val);
    } else {
      next.delete(key);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleResetFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const handlePageChange = (newPage) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(newPage));
    setSearchParams(next);
  };

  const handlePageSizeChange = (newLimit) => {
    const next = new URLSearchParams(searchParams);
    next.set('limit', String(newLimit));
    next.set('page', '1');
    setSearchParams(next);
  };

  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'discontinued', label: 'Discontinued' },
  ];

  const bookingOptions = [
    { value: '', label: 'All Booking Channels' },
    { value: 'true', label: 'Online Booking Available' },
    { value: 'false', label: 'Walk-in / POS Only' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Service Management
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Master service catalog, multi-branch price overrides, media galleries, stylist commissions, and resource requirements.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={() => navigate('/services/new')}
          className="shadow-sm"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Service
        </Button>
      </div>

      {/* Filter Toolbar */}
      <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <Input
              placeholder="Search service by name or slug..."
              value={search}
              onChange={(e) => updateParam('search', e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-[var(--text-muted)]" />}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:items-center gap-3 shrink-0">
            <div className="lg:w-[180px]">
              <CustomSelector
                options={categoryOptions}
                value={categoryId}
                onChange={(val) => updateParam('categoryId', val)}
                placeholder="Category"
              />
            </div>

            <div className="lg:w-[155px]">
              <CustomSelector
                options={statusOptions}
                value={status}
                onChange={(val) => updateParam('status', val)}
                placeholder="Status"
              />
            </div>

            <div className="lg:w-[195px]">
              <CustomSelector
                options={bookingOptions}
                value={onlineBookingEnabled}
                onChange={(val) => updateParam('onlineBooking', val)}
                placeholder="Booking Channel"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {(search || categoryId || status || onlineBookingEnabled) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-10 h-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-primary-500 bg-[var(--bg-input)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-color)] rounded-xl transition-all cursor-pointer shrink-0"
                title="Reset all filters"
                aria-label="Reset all filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

            <ViewToggle
              value={viewMode}
              onChange={(v) => {
                setViewMode(v);
                localStorage.setItem('sms_services_view_mode', v);
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Content Area: List View vs Grid View */}
      {isLoading ? (
        <div className="p-6 space-y-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : services.length === 0 ? (
        <div className="py-12 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
          <EmptyState
            icon={Scissors}
            title="No services found"
            description={
              search || categoryId || status || effectiveBranchId
                ? 'No salon services match your active filter criteria. Try adjusting your filters.'
                : 'Start by adding your first bookable service to build the salon catalog.'
            }
            action={
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => navigate('/services/new')}
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Create First Service
              </Button>
            }
          />
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden shadow-sm hover:border-primary-500/50 hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
              onClick={() => navigate(`/services/${svc.id}`)}
            >
              {/* Card Image Banner */}
              <div className="relative aspect-[16/10] bg-[var(--bg-app)] overflow-hidden">
                {svc.effectiveThumbnail ? (
                  <img
                    src={svc.effectiveThumbnail}
                    alt={svc.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-primary-500/40">
                    <Scissors className="w-8 h-8" />
                  </div>
                )}

                {/* Floating Status & Booking Badges */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
                  <Badge
                    variant={
                      svc.status === 'active'
                        ? 'success'
                        : svc.status === 'discontinued'
                        ? 'error'
                        : 'warning'
                    }
                    size="xs"
                    className="shadow-sm"
                  >
                    {svc.status}
                  </Badge>

                  {svc.onlineBookingEnabled ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/90 text-white shadow-sm flex items-center gap-1 backdrop-blur-md">
                      <CheckCircle2 className="w-3 h-3" /> Online
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 text-white shadow-sm flex items-center gap-1 backdrop-blur-md">
                      <AlertCircle className="w-3 h-3" /> Walk-in
                    </span>
                  )}
                </div>

                {/* Category Pill */}
                <div className="absolute bottom-2.5 left-2.5">
                  <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-black/70 text-white backdrop-blur-md">
                    {svc.category?.name || 'Uncategorized'}
                  </span>
                </div>
              </div>

              {/* Card Content */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h4 className="font-bold text-sm text-[var(--text-primary)] group-hover:text-primary-500 transition-colors line-clamp-1">
                    {svc.name}
                  </h4>
                  <p className="text-[11px] text-[var(--text-muted)] font-mono truncate">
                    /{svc.slug}
                  </p>
                  {svc.description && (
                    <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2">
                      {svc.description}
                    </p>
                  )}
                </div>

                {/* Pricing & Duration */}
                <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      ₹{Number(svc.effectiveBranchPrice || svc.basePriceAmount).toFixed(2)}
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)] block">
                      {svc.isBranchOverrideApplied ? (
                        <span className="text-primary-500 font-semibold">
                          Branch Override (Base ₹{Number(svc.basePriceAmount).toFixed(2)})
                        </span>
                      ) : (
                        'Org Base Price'
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-[var(--text-secondary)] font-medium">
                    <Clock className="w-3.5 h-3.5 text-primary-500" />
                    <span>{svc.effectiveBranchDuration || svc.baseDurationMinutes}m</span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div
                className="px-4 py-2.5 bg-[var(--bg-app)] border-t border-[var(--border-color)] flex items-center justify-between text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setQuickPriceService(svc)}
                    title="Quick edit price"
                  >
                    <DollarSign className="w-3.5 h-3.5 mr-0.5 text-emerald-500" />
                    Price
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setQuickStatusService(svc)}
                    title="Quick edit status"
                  >
                    Status
                  </Button>
                </div>

                <ServiceActionMenu
                  service={svc}
                  onView={(s) => navigate(`/services/${s.id}`)}
                  onEdit={(s) => navigate(`/services/${s.id}/edit`)}
                  onQuickPrice={(s) => setQuickPriceService(s)}
                  onQuickStatus={(s) => setQuickStatusService(s)}
                  onDelete={(s) => setDeletingServiceId(s.id)}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* LIST / TABLE VIEW */
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-app)] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Effective Price</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Online Booking</th>
                  <th className="py-3 px-4">Branch Pricing</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-secondary)]">
                {services.map((svc) => (
                  <tr
                    key={svc.id}
                    className="hover:bg-[var(--bg-app)] transition-colors cursor-pointer"
                    onClick={() => navigate(`/services/${svc.id}`)}
                  >
                    {/* Service Name & Media */}
                    <td className="py-3.5 px-4 font-bold text-[var(--text-primary)]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden shrink-0 flex items-center justify-center">
                          {svc.effectiveThumbnail ? (
                            <img
                              src={svc.effectiveThumbnail}
                              alt={svc.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Scissors className="w-4 h-4 text-primary-500/70" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--text-primary)] hover:text-primary-500 transition-colors truncate">
                            {svc.name}
                          </div>
                          <span className="text-[10px] text-[var(--text-muted)] font-mono">
                            /{svc.slug}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-primary-500">
                        {svc.category?.name || 'Uncategorized'}
                      </span>
                    </td>

                    {/* Effective Price (Clickable quick edit) */}
                    <td
                      className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]"
                      onClick={(e) => {
                        e.stopPropagation();
                        setQuickPriceService(svc);
                      }}
                      title="Click to quick-edit base price"
                    >
                      <div className="flex flex-col">
                        <span className="hover:underline hover:text-primary-500 cursor-pointer">
                          ₹{Number(svc.effectiveBranchPrice || svc.basePriceAmount).toFixed(2)}
                        </span>
                        {svc.isBranchOverrideApplied ? (
                          <span className="text-[10px] text-primary-500 font-semibold font-sans">
                            Override (Base ₹{Number(svc.basePriceAmount).toFixed(2)})
                          </span>
                        ) : (
                          <span className="text-[10px] text-[var(--text-muted)] font-sans">
                            Org Base Price
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Duration */}
                    <td className="py-3.5 px-4">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-primary-500" />
                        {svc.effectiveBranchDuration || svc.baseDurationMinutes}m
                      </span>
                    </td>

                    {/* Status (Clickable quick edit) */}
                    <td
                      className="py-3.5 px-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        setQuickStatusService(svc);
                      }}
                      title="Click to quick-edit status"
                    >
                      <Badge
                        variant={
                          svc.status === 'active'
                            ? 'success'
                            : svc.status === 'discontinued'
                            ? 'error'
                            : 'warning'
                        }
                        size="xs"
                        className="cursor-pointer hover:opacity-80"
                      >
                        {svc.status}
                      </Badge>
                    </td>

                    {/* Online Booking */}
                    <td className="py-3.5 px-4">
                      {svc.onlineBookingEnabled ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                          <AlertCircle className="w-3.5 h-3.5" /> Walk-in
                        </span>
                      )}
                    </td>

                    {/* Branch Pricing Indicator */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {svc.isBranchOverrideApplied ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary-500/10 text-primary-500 border border-primary-500/20 whitespace-nowrap">
                          Branch Override Active
                        </span>
                      ) : svc.hasBranchPricing ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary-500/5 text-[var(--text-muted)] border border-dashed border-[var(--border-color)] whitespace-nowrap">
                          Other Overrides
                        </span>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">Org Base</span>
                      )}
                    </td>

                    {/* Branch Availability Indicator */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {svc.hasBranchRestrictions ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 whitespace-nowrap">
                          Restricted
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 whitespace-nowrap">
                          All Branches
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ServiceActionMenu
                        service={svc}
                        onView={(s) => navigate(`/services/${s.id}`)}
                        onEdit={(s) => navigate(`/services/${s.id}/edit`)}
                        onQuickPrice={(s) => setQuickPriceService(s)}
                        onQuickStatus={(s) => setQuickStatusService(s)}
                        onDelete={(s) => setDeletingServiceId(s.id)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Server-Side Pagination from Backend */}
      {pagination.total > 0 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={handlePageChange}
          pageSize={pagination.limit}
          onPageSizeChange={handlePageSizeChange}
          pageSizeOptions={[10, 25, 50, 100]}
          totalItems={pagination.total}
          direction="top"
        />
      )}

      {/* QUICK PRICE MODAL */}
      <QuickEditPriceModal
        isOpen={Boolean(quickPriceService)}
        onClose={() => setQuickPriceService(null)}
        service={quickPriceService}
        onSave={(id, price) => quickPriceMutation.mutate({ id, price })}
        isLoading={quickPriceMutation.isPending}
      />

      {/* QUICK STATUS MODAL */}
      <QuickEditStatusModal
        isOpen={Boolean(quickStatusService)}
        onClose={() => setQuickStatusService(null)}
        service={quickStatusService}
        onSave={(id, status) => quickStatusMutation.mutate({ id, status })}
        isLoading={quickStatusMutation.isPending}
      />

      {/* DELETE CONFIRM DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deletingServiceId)}
        onClose={() => setDeletingServiceId(null)}
        onConfirm={() => deleteMutation.mutate(deletingServiceId)}
        title="Delete Service"
        message="Are you sure you want to delete this service? If past customer appointments, package logs, or transactions reference it, deletion will be blocked and Discontinued status will be recommended."
        confirmText="Delete Service"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};

export default ServiceListPage;
