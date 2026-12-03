import React, { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Scissors,
  DollarSign,
  Image as ImageIcon,
  Building,
  Percent,
  Package,
  Armchair,
  Edit2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../../components/shared/Button';
import { Badge } from '../../../components/shared/Badge';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { Skeleton } from '../../../components/shared/Skeleton';
import { OverviewTab } from '../components/tabs/OverviewTab';
import { PricingTab } from '../components/tabs/PricingTab';
import { MediaTab } from '../components/tabs/MediaTab';
import { BranchAvailabilityTab } from '../components/tabs/BranchAvailabilityTab';
import { CommissionTab } from '../components/tabs/CommissionTab';
import { RequiredProductsTab } from '../components/tabs/RequiredProductsTab';
import { RequiredResourcesTab } from '../components/tabs/RequiredResourcesTab';
import { QuickEditPriceModal } from '../components/QuickEditPriceModal';
import { QuickEditStatusModal } from '../components/QuickEditStatusModal';
import {
  useServiceDetails,
  useUpdateService,
  useQuickEditPrice,
  useQuickEditStatus,
} from '../hooks/useServices';
import { useServiceCategories } from '../../service-category/hooks/useServiceCategories';
import { useBranch } from '../../branch/context/BranchContext';
import { useAuth } from '../../../hooks/useAuth';

export const ServiceDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const organizationId = user?.organizationId;
  const { currentBranch } = useBranch();

  const currentTab = searchParams.get('tab') || 'overview';

  const { data: service, isLoading, isError, refetch } = useServiceDetails(
    id,
    organizationId,
    currentBranch?.id,
  );
  const { data: categoryData } = useServiceCategories({ organizationId });
  const categories = categoryData?.items || categoryData || [];

  const quickPriceMutation = useQuickEditPrice({
    organizationId,
    onSuccess: () => setIsQuickPriceOpen(false),
  });
  const quickStatusMutation = useQuickEditStatus({
    organizationId,
    onSuccess: () => setIsQuickStatusOpen(false),
  });

  const [isQuickPriceOpen, setIsQuickPriceOpen] = useState(false);
  const [isQuickStatusOpen, setIsQuickStatusOpen] = useState(false);

  const handleTabChange = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next);
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Scissors },
    { id: 'pricing', label: 'Branch Pricing', icon: DollarSign },
    { id: 'media', label: 'Media & Gallery', icon: ImageIcon },
    { id: 'availability', label: 'Branch Availability', icon: Building },
    { id: 'commission', label: 'Commission Rules', icon: Percent },
    { id: 'products', label: 'Required Products (BOM)', icon: Package },
    { id: 'resources', label: 'Required Resources', icon: Armchair },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="p-8 text-center space-y-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)]">
        <h3 className="text-base font-bold text-rose-500">Service Not Found</h3>
        <p className="text-xs text-[var(--text-muted)]">
          The requested service could not be retrieved or has been removed.
        </p>
        <Button type="button" variant="primary" onClick={() => navigate('/services')}>
          Back to Service Catalog
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header Card */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="hover:text-primary-500 flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Services
          </button>
          <span>/</span>
          <span className="font-semibold text-primary-500">
            {service.category?.name || 'Category'}
          </span>
          <span>/</span>
          <span className="text-[var(--text-primary)] font-bold truncate">
            {service.name}
          </span>
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden shrink-0 flex items-center justify-center">
              {service.effectiveThumbnail ? (
                <img
                  src={service.effectiveThumbnail}
                  alt={service.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Scissors className="w-6 h-6 text-primary-500/70" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold text-[var(--text-primary)]">
                  {service.name}
                </h1>
                <Badge
                  variant={
                    service.status === 'active'
                      ? 'success'
                      : service.status === 'discontinued'
                      ? 'error'
                      : 'warning'
                  }
                  size="sm"
                >
                  {service.status.toUpperCase()}
                </Badge>
              </div>

              <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mt-1 flex-wrap">
                <span className="font-mono">/{service.slug}</span>
                <span>•</span>
                <span className="font-medium text-[var(--text-primary)]">
                  Base: ₹{service.basePriceAmount}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-primary-500" />
                  {service.baseDurationMinutes} mins
                </span>
              </div>

              {currentBranch && (
                <div className="flex items-center gap-1.5 mt-2">
                  <Badge
                    variant={service.resolvedBranchPrice?.isOverride ? 'primary' : 'neutral'}
                    size="sm"
                  >
                    <Building className="w-3 h-3 mr-1 inline-block" />
                    {currentBranch.name}: ₹{service.resolvedBranchPrice?.priceAmount ?? service.basePriceAmount} ({service.resolvedBranchPrice?.durationMinutes ?? service.baseDurationMinutes}m)
                    {service.resolvedBranchPrice?.isOverride ? ' • Branch Override' : ' • Base Rate'}
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsQuickPriceOpen(true)}
            >
              <DollarSign className="w-3.5 h-3.5 mr-1 text-emerald-500" />
              Quick Price
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsQuickStatusOpen(true)}
            >
              Status
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => navigate(`/services/${id}/edit`)}
            >
              <Edit2 className="w-3.5 h-3.5 mr-1" />
              Edit Basics
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="p-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm">
        <UnderlineTabs
          tabs={tabs}
          activeTab={currentTab}
          onChange={handleTabChange}
        />
      </div>

      {/* Tab Panels */}
      <div className="min-h-[400px]">
        {currentTab === 'overview' && (
          <OverviewTab
            service={service}
            currentBranch={currentBranch}
            onEditBasics={() => navigate(`/services/${id}/edit`)}
          />
        )}
        {currentTab === 'pricing' && (
          <PricingTab
            serviceId={id}
            organizationId={organizationId}
            currentBranch={currentBranch}
          />
        )}
        {currentTab === 'media' && (
          <MediaTab service={service} organizationId={organizationId} />
        )}
        {currentTab === 'availability' && (
          <BranchAvailabilityTab
            serviceId={id}
            organizationId={organizationId}
            currentBranch={currentBranch}
          />
        )}
        {currentTab === 'commission' && (
          <CommissionTab serviceId={id} organizationId={organizationId} />
        )}
        {currentTab === 'products' && (
          <RequiredProductsTab serviceId={id} organizationId={organizationId} />
        )}
        {currentTab === 'resources' && (
          <RequiredResourcesTab
            serviceId={id}
            organizationId={organizationId}
            currentBranch={currentBranch}
          />
        )}
      </div>

      {/* QUICK PRICE MODAL */}
      <QuickEditPriceModal
        isOpen={isQuickPriceOpen}
        onClose={() => setIsQuickPriceOpen(false)}
        service={service}
        onSave={(svcId, price) => quickPriceMutation.mutate({ id: svcId, price })}
        isLoading={quickPriceMutation.isPending}
      />

      {/* QUICK STATUS MODAL */}
      <QuickEditStatusModal
        isOpen={isQuickStatusOpen}
        onClose={() => setIsQuickStatusOpen(false)}
        service={service}
        onSave={(svcId, status) => quickStatusMutation.mutate({ id: svcId, status })}
        isLoading={quickStatusMutation.isPending}
      />
    </div>
  );
};

export default ServiceDetailPage;
