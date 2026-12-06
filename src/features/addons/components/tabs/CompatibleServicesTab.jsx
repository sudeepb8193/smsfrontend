import { useState } from 'react';
import {
  Globe2,
  Info,
  Layers,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { Badge } from '../../../../components/shared/Badge';
import { Button } from '../../../../components/shared/Button';
import { Card } from '../../../../components/shared/Card';
import { ConfirmDialog } from '../../../../components/shared/ConfirmDialog';
import { CustomSelector } from '../../../../components/shared/CustomSelector';
import { EmptyState } from '../../../../components/shared/EmptyState';
import { ErrorMessage } from '../../../../components/shared/ErrorMessage';
import { Input } from '../../../../components/shared/Input';
import { Skeleton } from '../../../../components/shared/Skeleton';
import { Toggle } from '../../../../components/shared/Toggle';
import { useDebounce } from '../../../../hooks/useDebounce';
import {
  useAddAddonServiceMappings,
  useAddonServiceMappings,
  useRemoveAddonServiceMapping,
  useSearchCompatibleServices,
  useToggleMappingRecommended,
} from '../../hooks/useAddons';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../../utils/addonValidation';

export function CompatibleServicesTab({ addonId, canEdit = false }) {
  const { data, isLoading, isError, error, refetch } =
    useAddonServiceMappings(addonId);
  const addMutation = useAddAddonServiceMappings(addonId);
  const toggleRecommendedMutation = useToggleMappingRecommended(addonId);
  const removeMutation = useRemoveAddonServiceMapping(addonId);

  const [serviceSearch, setServiceSearch] = useState('');
  const debouncedSearch = useDebounce(serviceSearch, 300);
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [markRecommendedOnAdd, setMarkRecommendedOnAdd] = useState(false);
  const [removingMapping, setRemovingMapping] = useState(null);

  const { data: catalogServices = [], isLoading: searchingServices } =
    useSearchCompatibleServices(debouncedSearch, { enabled: canEdit });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        message={error?.message || 'Unable to load compatible services.'}
        onRetry={refetch}
      />
    );
  }

  const mappings = data?.items || [];
  const isUniversal = Boolean(data?.isUniversal);
  const mappedServiceIdSet = new Set(mappings.map((m) => m.serviceId));

  const availableOptions = (Array.isArray(catalogServices) ? catalogServices : [])
    .filter((svc) => !mappedServiceIdSet.has(svc.id))
    .map((svc) => ({
      value: svc.id,
      label: `${svc.name} (${formatCurrency(svc.basePriceAmount)} · ${svc.baseDurationMinutes}m)`,
    }));

  const handleAddMappings = async (e) => {
    e.preventDefault();
    if (!selectedServiceIds.length) return;
    await addMutation.mutateAsync(
      selectedServiceIds.map((serviceId) => ({
        serviceId,
        isRecommended: markRecommendedOnAdd,
      })),
    );
    setSelectedServiceIds([]);
    setMarkRecommendedOnAdd(false);
  };

  const handleConfirmRemove = async () => {
    if (!removingMapping) return;
    await removeMutation.mutateAsync(removingMapping.serviceId);
    setRemovingMapping(null);
  };

  const isLastMapping = mappings.length === 1;

  return (
    <div className="space-y-6">
      {/* Universal vs Restricted Status Banner */}
      <Card className="p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary-500">
              Service Compatibility Matrix
            </span>
            <h3 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              Compatible Base Services
            </h3>
          </div>
          <Badge variant={isUniversal ? 'primary' : 'success'} size="medium">
            {isUniversal
              ? 'Universal (Available for All Services)'
              : `Restricted to ${mappings.length} Service(s)`}
          </Badge>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] flex items-start gap-2.5 text-xs text-[var(--text-muted)]">
          <Info className="w-4 h-4 text-primary-500 shrink-0 mt-0.5" />
          <span>
            {isUniversal
              ? 'This add-on currently has zero specific service mappings, so it is universally available across all compatible services. Add specific services below to restrict where it is suggested.'
              : 'Only the mapped services below will offer this add-on during booking and checkout. Recommended add-ons appear first and are highlighted as upsells.'}
          </span>
        </div>
      </Card>

      {/* Add Service Mapping Form (Owner only) */}
      {canEdit && (
        <Card className="p-5 space-y-4">
          <h4 className="text-sm font-bold text-[var(--text-primary)]">
            Add Compatible Services
          </h4>
          <form onSubmit={handleAddMappings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Filter Service Catalog (Server-side)"
                placeholder="Search active services by name or slug..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-[var(--text-muted)]" />}
              />

              <CustomSelector
                label="Select Services to Map"
                isMulti
                isSearchable
                options={availableOptions}
                value={selectedServiceIds}
                onChange={(vals) =>
                  setSelectedServiceIds(Array.isArray(vals) ? vals : [])
                }
                placeholder={
                  searchingServices
                    ? 'Searching services...'
                    : 'Choose one or more services...'
                }
                helperText="Discontinued services are excluded automatically."
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[var(--border-color)]">
              <Toggle
                label="Mark as Recommended Upsell"
                description="Recommended add-ons appear first in booking & checkout prompts"
                checked={markRecommendedOnAdd}
                onChange={setMarkRecommendedOnAdd}
              />

              <Button
                type="submit"
                variant="primary"
                icon={Plus}
                loading={addMutation.isPending}
                disabled={selectedServiceIds.length === 0}
              >
                Add Mapping{selectedServiceIds.length > 1 ? 's' : ''}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Mapped Services List */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[var(--text-primary)]">
            Mapped Services ({mappings.length})
          </h4>
        </div>

        {mappings.length === 0 ? (
          <EmptyState
            icon={Globe2}
            title="Universally Available Across All Services"
            description="No service restrictions are configured. Every active service in your organization can offer this add-on."
          />
        ) : (
          <div className="rounded-xl border border-[var(--border-color)] overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--bg-app)] text-[var(--text-muted)] border-b border-[var(--border-color)] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Base Price</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Recommended</th>
                  {canEdit && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {mappings.map((mapping) => (
                  <tr
                    key={mapping.id}
                    className="hover:bg-[var(--bg-app)] transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                        <span className="font-bold text-[var(--text-primary)]">
                          {mapping.service?.name}
                        </span>
                        {mapping.service?.status === 'discontinued' && (
                          <Badge variant="danger" size="small">
                            Discontinued
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      {mapping.service?.categoryName || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-[var(--text-primary)]">
                      {formatCurrency(mapping.service?.basePriceAmount)}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      {formatDurationMinutes(
                        mapping.service?.baseDurationMinutes,
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          toggleRecommendedMutation.mutate({
                            serviceId: mapping.serviceId,
                            isRecommended: !mapping.isRecommended,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                          mapping.isRecommended
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                            : 'bg-[var(--bg-app)] text-[var(--text-muted)] border-[var(--border-color)]'
                        } ${canEdit ? 'cursor-pointer hover:border-amber-500/50' : 'cursor-default opacity-80'}`}
                        title={
                          canEdit
                            ? 'Toggle recommended upsell priority'
                            : 'Read-only'
                        }
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            mapping.isRecommended ? 'fill-amber-500 text-amber-500' : ''
                          }`}
                        />
                        <span>
                          {mapping.isRecommended ? 'Recommended' : 'Standard'}
                        </span>
                      </button>
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="small"
                          icon={Trash2}
                          onClick={() => setRemovingMapping(mapping)}
                          className="text-rose-500 hover:bg-rose-500/10"
                        >
                          Remove
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(removingMapping)}
        onClose={() => setRemovingMapping(null)}
        onConfirm={handleConfirmRemove}
        loading={removeMutation.isPending}
        variant={isLastMapping ? 'warning' : 'danger'}
        title={
          isLastMapping
            ? 'Remove Last Service Mapping?'
            : 'Remove Service Mapping'
        }
        message={
          isLastMapping
            ? `Removing "${removingMapping?.service?.name}" will leave this add-on with zero service mappings. It will immediately become UNIVERSALLY AVAILABLE across all services (this will not delete the add-on). Continue?`
            : `Remove compatibility mapping with "${removingMapping?.service?.name}"? The add-on itself will remain intact.`
        }
        confirmText={
          isLastMapping ? 'Make Universal & Remove' : 'Remove Mapping'
        }
      />
    </div>
  );
}

export default CompatibleServicesTab;
