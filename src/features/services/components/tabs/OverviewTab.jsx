import React from 'react';
import {
  Clock,
  DollarSign,
  Tag,
  CheckCircle2,
  AlertCircle,
  Percent,
  Calendar,
  Layers,
  Sparkles,
  Users,
  Building,
  Edit2,
} from 'lucide-react';
import { Badge } from '../../../../components/shared/Badge';
import { ServicePortalPreview } from '../ServicePortalPreview';

export const OverviewTab = ({ service, currentBranch, onEditBasics }) => {
  if (!service) return null;

  const basePrice = Number(service.basePriceAmount) || 0;
  const discount = Number(service.defaultDiscountPercentage) || 0;
  const hasDiscount = discount > 0 && discount <= 100;
  const discountedPrice = hasDiscount
    ? Math.round(basePrice * (1 - discount / 100) * 100) / 100
    : basePrice;

  const categoryName = service.category?.name || 'Uncategorized';
  const categoryThumb =
    service.category?.serviceCategoryMedia?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl ||
    service.category?.media?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl ||
    '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Details Column */}
      <div className="lg:col-span-7 space-y-6">
        {/* Core Profile Card */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-primary-500 uppercase tracking-wider">
                {categoryName}
              </span>
              <h2 className="text-xl font-bold text-[var(--text-primary)] mt-0.5">
                {service.name}
              </h2>
              <p className="text-xs font-mono text-[var(--text-muted)] mt-1">
                Slug: /{service.slug}
              </p>
            </div>

            <div className="flex items-center gap-2">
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
              {onEditBasics && (
                <button
                  type="button"
                  onClick={onEditBasics}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-primary-500 hover:bg-primary-500/10 transition-colors"
                  title="Edit service basics"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {service.description && (
            <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] leading-relaxed">
              {service.description}
            </div>
          )}

          {currentBranch && (
            <div className="p-3 rounded-xl bg-primary-500/5 border border-primary-500/20 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-primary-500 shrink-0" />
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">
                    Active Branch: {currentBranch.name}
                  </span>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {service.resolvedBranchPrice?.isOverride
                      ? 'Branch-specific override applied'
                      : 'Standard organization rate applied'}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-bold text-primary-500">
                  ₹{service.resolvedBranchPrice?.priceAmount ?? basePrice}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {service.resolvedBranchPrice?.durationMinutes ?? service.baseDurationMinutes} mins
                </span>
              </div>
            </div>
          )}

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Base Price</span>
              <div className="text-base font-black text-[var(--text-primary)] mt-1">
                ₹{basePrice}
              </div>
              {hasDiscount && (
                <span className="text-[10px] text-emerald-500 font-bold">
                  ₹{discountedPrice} ({discount}% off)
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Duration</span>
              <div className="text-base font-black text-[var(--text-primary)] mt-1 flex items-center gap-1">
                <Clock className="w-4 h-4 text-primary-500" />
                {service.baseDurationMinutes}m
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">Standard slot</span>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Tax Policy</span>
              <div className="text-xs font-bold text-[var(--text-primary)] mt-1">
                {service.isTaxInclusive ? 'Inclusive' : 'Exclusive'}
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">
                {service.taxRateOverridePercentage ? `${service.taxRateOverridePercentage}% Override` : 'Org Default Tax'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)]">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Booking Channel</span>
              <div className="text-xs font-bold text-[var(--text-primary)] mt-1">
                {service.onlineBookingEnabled ? 'Online & Walk-in' : 'Walk-in Only'}
              </div>
              <span className="text-[10px] text-[var(--text-muted)]">
                {service.onlineBookingEnabled ? 'Available on portal' : 'Internal POS only'}
              </span>
            </div>
          </div>
        </div>

        {/* Integration Summary Card */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary-500" />
            Service Integration Status
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-indigo-500" />
                <span className="font-medium text-[var(--text-primary)]">Branch Availability</span>
              </div>
              <span className="font-bold text-[var(--text-secondary)]">
                {service.serviceBranchAvailability?.length > 0
                  ? `${service.serviceBranchAvailability.length} Restricted`
                  : 'All Branches'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-500" />
                <span className="font-medium text-[var(--text-primary)]">Branch Price Overrides</span>
              </div>
              <span className="font-bold text-[var(--text-secondary)]">
                {service.serviceBranchPricing?.length || 0} Override(s)
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-sky-500" />
                <span className="font-medium text-[var(--text-primary)]">Assigned Stylists</span>
              </div>
              <span className="font-bold text-[var(--text-secondary)]">
                {service._count?.staffServices || 0} Staff Member(s)
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-500" />
                <span className="font-medium text-[var(--text-primary)]">Commission Defaults</span>
              </div>
              <span className="font-bold text-[var(--text-secondary)]">
                {service.serviceCommissionDefaults?.isCommissionEligible === false
                  ? 'Ineligible (0%)'
                  : `${service.serviceCommissionDefaults?.commissionValue || 0}% Default`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Portal Card Preview */}
      <div className="lg:col-span-5 space-y-4">
        <div className="sticky top-4">
          <ServicePortalPreview
            name={service.name}
            categoryName={categoryName}
            description={service.description}
            basePrice={service.basePriceAmount}
            durationMinutes={service.baseDurationMinutes}
            defaultDiscount={service.defaultDiscountPercentage}
            onlineBookingEnabled={service.onlineBookingEnabled}
            status={service.status}
            thumbnailUrl={service.effectiveThumbnail || ''}
            categoryThumbnailUrl={categoryThumb}
          />
        </div>
      </div>
    </div>
  );
};
