import {
  AlertTriangle,
  Building2,
  Clock,
  Globe,
  Layers,
  Package,
  Pencil,
  Percent,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../../../../components/shared/Badge';
import { Button } from '../../../../components/shared/Button';
import { Card } from '../../../../components/shared/Card';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../../utils/addonValidation';

export function AddonOverviewTab({ addon, canEdit = false, onEdit }) {
  const isServiceAddon = addon.addonType === 'service_addon';

  return (
    <div className="space-y-6">
      {addon.discontinuedProductWarning && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold">Discontinued Linked Product Warning</h4>
            <p>{addon.discontinuedProductWarning}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Add-on Type
          </span>
          <div className="flex items-center gap-2 pt-1">
            {isServiceAddon ? (
              <Sparkles className="w-4 h-4 text-primary-500" />
            ) : (
              <Package className="w-4 h-4 text-primary-500" />
            )}
            <span className="text-sm font-bold text-[var(--text-primary)]">
              {isServiceAddon ? 'Service Add-on' : 'Product Add-on'}
            </span>
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Selling Price
          </span>
          <div className="text-xl font-black text-[var(--text-primary)] pt-0.5">
            {formatCurrency(addon.priceAmount)}
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {isServiceAddon ? 'Duration Extension' : 'Catalog Product Link'}
          </span>
          <div className="text-sm font-bold text-[var(--text-primary)] pt-1 flex items-center gap-1.5">
            {isServiceAddon ? (
              <>
                <Clock className="w-4 h-4 text-primary-500" />
                <span>+{formatDurationMinutes(addon.durationMinutes)}</span>
              </>
            ) : addon.linkedProductId ? (
              <span className="truncate">
                {addon.linkedProduct?.name ||
                  `Linked (${addon.linkedProductId.slice(0, 8)}...)`}
              </span>
            ) : (
              <span className="text-[var(--text-muted)] font-medium">
                Standalone (No product link)
              </span>
            )}
          </div>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Online Booking
          </span>
          <div className="pt-1 flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary-500" />
            <Badge
              variant={addon.onlineBookingEnabled ? 'success' : 'neutral'}
              size="small"
            >
              {addon.onlineBookingEnabled ? 'Enabled Online' : 'POS / Desk Only'}
            </Badge>
          </div>
        </Card>
      </div>

      <Card className="p-5 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
              Add-on Definition
            </span>
            <h3 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              Configuration Summary
            </h3>
          </div>
          {canEdit && (
            <Button
              variant="outline"
              size="small"
              icon={Pencil}
              onClick={onEdit}
            >
              Edit Definition
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Description
              </h4>
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {addon.description || 'No description provided.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                  <Layers className="w-3.5 h-3.5 text-primary-500" />
                  <span>Service Scope</span>
                </div>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {addon.isUniversalServiceMapping
                    ? 'Universal (All Services)'
                    : `${addon.serviceMappingsCount} Mapped Service(s)`}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                  <Building2 className="w-3.5 h-3.5 text-primary-500" />
                  <span>Branch Scope</span>
                </div>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {addon.hasBranchRestrictions
                    ? `${addon.branchRestrictionsCount} Branch Rule(s)`
                    : 'All Active Branches'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                  <Percent className="w-3.5 h-3.5 text-primary-500" />
                  <span>Commission</span>
                </div>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {!addon.commissionDefaults
                    ? 'Not Configured (0%)'
                    : !addon.commissionDefaults.isCommissionEligible
                      ? 'Ineligible (₹0.00)'
                      : addon.commissionDefaults.commissionType === 'percentage'
                        ? `${addon.commissionDefaults.commissionValue}%`
                        : `${formatCurrency(addon.commissionDefaults.commissionValue)} / unit`}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Preview Image
            </h4>
            <div className="aspect-[16/10] rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] overflow-hidden flex items-center justify-center">
              {addon.imageUrl ? (
                <img
                  src={addon.imageUrl}
                  alt={addon.name}
                  className="w-full h-full object-cover"
                />
              ) : isServiceAddon ? (
                <Sparkles className="w-8 h-8 text-primary-500/40" />
              ) : (
                <Package className="w-8 h-8 text-primary-500/40" />
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default AddonOverviewTab;
