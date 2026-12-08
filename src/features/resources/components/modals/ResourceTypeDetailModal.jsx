import Modal from '../../../../components/shared/Modal';
import Button from '../../../../components/shared/Button';
import Badge from '../../../../components/shared/Badge';
import Skeleton from '../../../../components/shared/Skeleton';
import { renderResourceIcon } from '../../../../components/shared/IconPicker';
import { useResourceTypeDetail } from '../../hooks/useResources';
import { RESOURCE_CATEGORY_LABELS, RESOURCE_STATUS_META } from '../../utils/resourceHelpers';

export default function ResourceTypeDetailModal({
  isOpen,
  onClose,
  organizationId,
  resourceTypeId,
}) {
  const { data, isLoading } = useResourceTypeDetail(
    organizationId,
    isOpen ? resourceTypeId : null,
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Resource Type Details"
      size="large"
      footer={
        <Button type="button" variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {isLoading || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-color)]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary-500/15 text-primary-500 flex items-center justify-center shrink-0">
                {renderResourceIcon(data.iconKey, data.category, 'w-6 h-6')}
              </div>
              <div>
                <h4 className="text-base font-bold text-[var(--text-primary)]">{data.name}</h4>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="neutral" size="small">
                    {RESOURCE_CATEGORY_LABELS[data.category] || data.category}
                  </Badge>
                  <Badge variant={data.status === 'active' ? 'success' : 'danger'} size="small">
                    {data.status === 'active' ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="text-right text-xs">
              <div className="text-[var(--text-muted)]">Physical Resources</div>
              <div className="text-xl font-black text-[var(--text-primary)]">
                {data.physicalResourceCount ?? 0}
              </div>
            </div>
          </div>

          {data.description && (
            <div className="text-xs text-[var(--text-secondary)] p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)]">
              {data.description}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-[var(--border-color)] space-y-2.5">
              <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Physical Instances ({data.physicalResources?.length || 0})
              </h5>
              {data.physicalResources?.length ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {data.physicalResources.map((r) => {
                    const sm = RESOURCE_STATUS_META[r.status] || RESOURCE_STATUS_META.active;
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-input)] text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">{r.label}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {r.branch?.name} • Cap {r.capacity}
                          </div>
                        </div>
                        <Badge variant={sm.variant} size="small">
                          {sm.label}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-[var(--text-muted)] py-4 text-center">
                  No physical resources assigned yet.
                </div>
              )}
            </div>

            <div className="p-4 rounded-2xl border border-[var(--border-color)] space-y-2.5">
              <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Linked Services ({data.serviceMappings?.length || 0})
              </h5>
              {data.serviceMappings?.length ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {data.serviceMappings.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-input)] text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[var(--text-primary)]">
                          {m.service?.name || 'Service'}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          Qty required: {m.quantityRequired}
                        </div>
                      </div>
                      <Badge
                        variant={m.requirementLevel === 'required' ? 'primary' : 'neutral'}
                        size="small"
                      >
                        {m.requirementLevel}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[var(--text-muted)] py-4 text-center">
                  No service mappings attached.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
