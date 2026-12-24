import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  Layers,
  MapPin,
  RefreshCw,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import Modal from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import CustomSelector from '../../../components/shared/CustomSelector';
import DatePicker from '../../../components/shared/DatePicker';
import Textarea from '../../../components/shared/Textarea';
import Skeleton from '../../../components/shared/Skeleton';
import EmptyState from '../../../components/shared/EmptyState';
import QuickAddCustomerModal from '../../customers/components/QuickAddCustomerModal';
import { NoShowRiskBadge } from './AppointmentBadges';
import {
  useAppointmentFilterLookups,
  useAppointmentMutations,
  useBookingAddons,
  useBookingCustomers,
  useBookingResources,
  useBookingServices,
  useBookingStaff,
  usePortalBranches,
} from '../hooks/useAppointments';
import {
  STAFF_BOOKING_SOURCE_OPTIONS,
  extractAppointmentErrMsg,
  formatDurationLabel,
  formatMoney,
} from '../utils/appointmentConstants';
import * as api from '../api/appointmentsApi';

function AddonChipsForLine({
  orgId,
  branchId,
  serviceId,
  selectedAddons = [],
  onToggleAddon,
  onQtyChange,
  isPortal,
  currencyCode,
}) {
  const { data, isLoading } = useBookingAddons(
    { branchId, serviceId },
    orgId,
    isPortal,
    Boolean(branchId && serviceId),
  );

  const items = data?.items || [];

  if (isLoading) {
    return (
      <div className="flex gap-2 mt-2">
        <Skeleton className="h-7 w-24 rounded-lg" />
        <Skeleton className="h-7 w-28 rounded-lg" />
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="pt-2 border-t border-[var(--border-color)] space-y-1.5">
      <p className="text-[11px] font-semibold text-[var(--text-muted)]">
        Compatible Add-ons (optional)
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((addon) => {
          const picked = selectedAddons.find((a) => a.addonId === addon.id);
          const isSelected = Boolean(picked);
          const extMins =
            addon.addonType === 'service_addon' ? addon.durationMinutes || 0 : 0;

          return (
            <div
              key={addon.id}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs transition-all ${
                isSelected
                  ? 'bg-primary-500/15 border-primary-500 text-primary-700 dark:text-primary-300 font-semibold'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-primary-500/50'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleAddon(addon)}
                className="flex items-center gap-1 cursor-pointer text-left"
              >
                {addon.isRecommended && (
                  <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                )}
                <span>{addon.name}</span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  ({formatMoney(addon.priceAmount, currencyCode)}
                  {extMins > 0 ? `, +${extMins}m` : ''})
                </span>
              </button>
              {isSelected && (
                <div className="flex items-center gap-1 pl-1 border-l border-primary-500/30">
                  <button
                    type="button"
                    onClick={() =>
                      onQtyChange(addon.id, Math.max(1, (picked.quantity || 1) - 1))
                    }
                    className="w-4 h-4 rounded hover:bg-primary-500/20 flex items-center justify-center cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="w-3.5 text-center font-bold">
                    {picked.quantity || 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onQtyChange(addon.id, Math.min(20, (picked.quantity || 1) + 1))
                    }
                    className="w-4 h-4 rounded hover:bg-primary-500/20 flex items-center justify-center cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ServiceConfigurationCard({
  orgId,
  branchId,
  line,
  index,
  totalLines,
  onChangeStaff,
  onChangeResource,
  onToggleAddon,
  onQtyChange,
  onMoveUp,
  onMoveDown,
  onRemove,
  isPortal,
  currencyCode,
}) {
  const { data: eligibleStaff = [], isLoading: loadingStaff } = useBookingStaff(
    { branchId, serviceId: line.serviceId },
    orgId,
    isPortal,
    Boolean(branchId && line.serviceId),
  );

  const { data: resourceInfo } = useBookingResources(
    { branchId, serviceId: line.serviceId },
    orgId,
    Boolean(branchId && line.serviceId && !isPortal),
  );

  const staffOptions = [
    { value: '', label: 'Any Available Eligible Staff' },
    ...eligibleStaff.map((s) => ({
      value: s.id,
      label: `${s.fullName} (${s.primaryDesignation} • ${s.effectiveDurationMinutes}m)`,
    })),
  ];

  const selectedStaffObj = eligibleStaff.find((s) => s.id === line.staffId);
  const serviceDuration =
    selectedStaffObj?.effectiveServiceDurationMinutes ??
    selectedStaffObj?.effectiveDurationMinutes ??
    line.baseDurationMinutes;

  const resourceOptions = [
    { value: '', label: 'Auto-assign available resource' },
    ...(resourceInfo?.resources || []).map((r) => ({
      value: r.id,
      label: `${r.label} (${r.resourceType?.name || 'Resource'})`,
    })),
  ];

  return (
    <div className="p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-6 h-6 rounded-full bg-primary-500/15 text-primary-600 dark:text-primary-400 text-xs font-bold flex items-center justify-center shrink-0">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
              {line.serviceName}
            </h4>
            <p className="text-xs text-[var(--text-muted)] truncate">
              {formatMoney(line.priceAmount, currencyCode)} •{' '}
              {formatDurationLabel(serviceDuration)}
              {line.requiredResources?.length > 0
                ? ` • Requires: ${line.requiredResources
                    .map((r) => r.resourceTypeName)
                    .join(', ')}`
                : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {totalLines > 1 && (
            <>
              <button
                type="button"
                disabled={index === 0}
                onClick={onMoveUp}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                aria-label="Move service earlier"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={index === totalLines - 1}
                onClick={onMoveDown}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                aria-label="Move service later"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
            aria-label={`Remove ${line.serviceName}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 ${
          !isPortal && resourceInfo?.requiresResource ? 'md:grid-cols-2' : ''
        } gap-2.5`}
      >
        <CustomSelector
          size="sm"
          label="Assigned Staff"
          options={staffOptions}
          value={line.staffId || ''}
          onChange={(val) => {
            const found = eligibleStaff.find((s) => s.id === val);
            onChangeStaff(val || '', found);
          }}
          isClearable={false}
          disabled={loadingStaff}
          placeholder={
            loadingStaff ? 'Loading eligible staff...' : 'Any eligible staff'
          }
        />

        {!isPortal && resourceInfo?.requiresResource && (
          <CustomSelector
            size="sm"
            label="Specific Resource (Optional)"
            options={resourceOptions}
            value={line.preferredResourceId || ''}
            onChange={(val) => onChangeResource(val || '')}
            isClearable={false}
            placeholder="Auto-assign available resource"
          />
        )}
      </div>

      {!loadingStaff && eligibleStaff.length === 0 && (
        <div className="text-xs text-rose-500 font-medium flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>
            No eligible active staff assigned to perform this service at the selected branch.
          </span>
        </div>
      )}

      <AddonChipsForLine
        orgId={orgId}
        branchId={branchId}
        serviceId={line.serviceId}
        selectedAddons={line.addons}
        onToggleAddon={onToggleAddon}
        onQtyChange={onQtyChange}
        isPortal={isPortal}
        currencyCode={currencyCode}
      />
    </div>
  );
}

function CreateAppointmentFormContent({
  isOpen,
  onClose,
  orgId,
  defaultBranchId = '',
  mode = 'staff',
  onBooked,
}) {
  const isPortal = mode === 'portal';

  const [customerSearch, setCustomerSearch] = useState('');
  const [debouncedCustomerSearch, setDebouncedCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const [selectedBranchId, setSelectedBranchId] = useState(defaultBranchId || '');
  const [serviceSearch, setServiceSearch] = useState('');
  const [debouncedServiceSearch, setDebouncedServiceSearch] = useState('');
  const [selectedServices, setSelectedServices] = useState([]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCustomerSearch(customerSearch), 250);
    return () => clearTimeout(t);
  }, [customerSearch]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedServiceSearch(serviceSearch), 250);
    return () => clearTimeout(t);
  }, [serviceSearch]);

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [bookingSource, setBookingSource] = useState(
    isPortal ? 'online_portal' : 'staff_booked',
  );
  const [notes, setNotes] = useState('');
  const [submitConflict, setSubmitConflict] = useState(null);

  const { branches: staffBranches } = useAppointmentFilterLookups(selectedBranchId, orgId);
  const { data: portalBranches = [] } = usePortalBranches(orgId, isOpen && isPortal);
  const branchList = isPortal ? portalBranches : staffBranches;
  const branchId = selectedBranchId || defaultBranchId || branchList[0]?.id || '';

  const { data: customers = [], isFetching: loadingCustomers } = useBookingCustomers(
    debouncedCustomerSearch,
    orgId,
    isOpen && !isPortal,
  );

  const { data: catalogServices = [], isFetching: loadingServices } = useBookingServices(
    { branchId, search: debouncedServiceSearch, date: appointmentDate },
    orgId,
    isPortal,
    Boolean(isOpen && branchId),
  );

  const { create } = useAppointmentMutations(orgId);

  const branchOptions = branchList.map((b) => ({
    value: b.id,
    label: b.code ? `${b.name} (${b.code})` : b.name,
  }));

  const selectedBranchObj = branchList.find((b) => b.id === branchId);

  const handleSyncServicesFromDropdown = (nextIds) => {
    const idSet = new Set(nextIds || []);
    setSelectedServices((prev) => {
      const kept = prev.filter((item) => idSet.has(item.serviceId));
      const keptIds = new Set(kept.map((item) => item.serviceId));
      const newlyAdded = (nextIds || [])
        .filter((id) => !keptIds.has(id))
        .map((id) => {
          const svc = catalogServices.find((s) => s.id === id);
          if (!svc) return null;
          return {
            serviceId: svc.id,
            serviceName: svc.name,
            priceAmount: svc.effectivePriceAmount ?? svc.basePriceAmount,
            baseDurationMinutes:
              svc.effectiveDurationMinutes ?? svc.baseDurationMinutes,
            requiredResources: svc.requiredResources || [],
            staffId: '',
            staffName: '',
            staffDurationOverride: null,
            preferredResourceId: '',
            addons: [],
          };
        })
        .filter(Boolean);
      return [...kept, ...newlyAdded];
    });
    setSelectedSlot(null);
  };

  const customerDropdownOptions = useMemo(() => {
    const map = new Map();
    if (selectedCustomer) {
      map.set(selectedCustomer.id, selectedCustomer);
    }
    for (const c of customers) {
      map.set(c.id, c);
    }
    return Array.from(map.values()).map((c) => ({
      value: c.id,
      label: c.fullName,
      sublabel: `${c.customerCode} • ${c.phoneNumber || c.email || 'No contact'}`,
      badge: c.isBlocked
        ? 'Blocked'
        : c.noShowRisk?.hasNoShowRisk
        ? `Risk (${c.noShowRisk.recentNoShowCount})`
        : null,
      badgeVariant: c.isBlocked
        ? 'danger'
        : c.noShowRisk?.hasNoShowRisk
        ? 'warning'
        : 'neutral',
    }));
  }, [customers, selectedCustomer]);

  const handleToggleAddon = (lineIdx, addon) => {
    setSelectedServices((prev) =>
      prev.map((line, idx) => {
        if (idx !== lineIdx) return line;
        const exists = line.addons.some((a) => a.addonId === addon.id);
        const nextAddons = exists
          ? line.addons.filter((a) => a.addonId !== addon.id)
          : [
              ...line.addons,
              {
                addonId: addon.id,
                name: addon.name,
                addonType: addon.addonType,
                priceAmount: addon.priceAmount,
                durationMinutes:
                  addon.addonType === 'service_addon' ? addon.durationMinutes || 0 : 0,
                quantity: 1,
              },
            ];
        return { ...line, addons: nextAddons };
      }),
    );
    setSelectedSlot(null);
  };

  const handleAddonQtyChange = (lineIdx, addonId, qty) => {
    setSelectedServices((prev) =>
      prev.map((line, idx) => {
        if (idx !== lineIdx) return line;
        return {
          ...line,
          addons: line.addons.map((a) =>
            a.addonId === addonId ? { ...a, quantity: qty } : a,
          ),
        };
      }),
    );
    setSelectedSlot(null);
  };

  const totals = useMemo(() => {
    let totalDuration = 0;
    let totalAmount = 0;
    let addonExtMinutes = 0;

    for (const line of selectedServices) {
      const svcDur = line.staffDurationOverride ?? line.baseDurationMinutes ?? 0;
      const lineAddonDur = line.addons.reduce(
        (s, a) => s + (a.durationMinutes || 0) * (a.quantity || 1),
        0,
      );
      const lineAddonPrice = line.addons.reduce(
        (s, a) => s + (a.priceAmount || 0) * (a.quantity || 1),
        0,
      );
      addonExtMinutes += lineAddonDur;
      totalDuration += svcDur + lineAddonDur;
      totalAmount += (line.priceAmount || 0) + lineAddonPrice;
    }

    return { totalDuration, totalAmount, addonExtMinutes };
  }, [selectedServices]);

  const slotsPayload = useMemo(
    () => ({
      branchId,
      date: appointmentDate,
      channel: isPortal ? 'online_portal' : 'staff_desk',
      services: selectedServices.map((s) => ({
        serviceId: s.serviceId,
        staffId: s.staffId || undefined,
        preferredResourceId: s.preferredResourceId || undefined,
        addons: s.addons.map((a) => ({
          addonId: a.addonId,
          quantity: a.quantity || 1,
        })),
      })),
    }),
    [branchId, appointmentDate, isPortal, selectedServices],
  );

  const slotsQuery = useQuery({
    queryKey: ['appointments', 'wizardSlots', orgId || 'no-org', slotsPayload],
    queryFn: () =>
      isPortal
        ? api.checkPortalAvailableSlots(slotsPayload, orgId)
        : api.checkAvailableSlots(slotsPayload, orgId),
    enabled: Boolean(
      isOpen && branchId && selectedServices.length > 0 && appointmentDate,
    ),
    retry: false,
  });

  const availabilityData = slotsQuery.data || null;
  const currencyCode = availabilityData?.currencyCode || 'INR';
  const availabilityError = slotsQuery.isError
    ? extractAppointmentErrMsg(slotsQuery.error, 'Unable to compute available slots.')
    : '';

  const serviceDropdownOptions = useMemo(() => {
    const map = new Map();
    for (const s of selectedServices) {
      map.set(s.serviceId, {
        value: s.serviceId,
        label: s.serviceName,
        sublabel: `${formatDurationLabel(s.baseDurationMinutes)} • ${formatMoney(s.priceAmount, currencyCode)}`,
      });
    }
    for (const svc of catalogServices) {
      map.set(svc.id, {
        value: svc.id,
        label: svc.name,
        sublabel: `${svc.category?.name || 'Service'} • ${formatDurationLabel(
          svc.effectiveDurationMinutes ?? svc.baseDurationMinutes,
        )} • ${formatMoney(
          svc.effectivePriceAmount ?? svc.basePriceAmount,
          currencyCode,
        )}`,
        badge: svc.requiredResources?.length > 0 ? 'Resource' : null,
      });
    }
    return Array.from(map.values());
  }, [catalogServices, selectedServices, currencyCode]);

  const groupedSlots = useMemo(() => {
    const slots = availabilityData?.slots || [];
    const groups = { morning: [], afternoon: [], evening: [] };
    for (const s of slots) {
      const hour = Number((s.startTime || '00:00').split(':')[0]);
      if (hour < 12) groups.morning.push(s);
      else if (hour < 17) groups.afternoon.push(s);
      else groups.evening.push(s);
    }
    return [
      { key: 'morning', label: 'Morning (Before 12:00)', items: groups.morning },
      { key: 'afternoon', label: 'Afternoon (12:00 – 16:59)', items: groups.afternoon },
      { key: 'evening', label: 'Evening (17:00+)', items: groups.evening },
    ].filter((g) => g.items.length > 0);
  }, [availabilityData?.slots]);

  const canSubmit = Boolean(
    (isPortal || (selectedCustomer && !selectedCustomer.isBlocked)) &&
      branchId &&
      selectedServices.length > 0 &&
      selectedSlot,
  );

  const handleSubmitBooking = async () => {
    if (!canSubmit) return;
    setSubmitConflict(null);

    try {
      const created = await create.mutateAsync({
        isPortal,
        payload: {
          customerId: isPortal ? undefined : selectedCustomer?.id,
          branchId,
          appointmentDate,
          startTime: selectedSlot.startTime,
          bookingSource: isPortal ? 'online_portal' : bookingSource,
          notes: notes.trim() || undefined,
          services: selectedServices.map((s, idx) => ({
            serviceId: s.serviceId,
            staffId: s.staffId || selectedSlot.lineItems?.[idx]?.staffId || undefined,
            preferredResourceId: s.preferredResourceId || undefined,
            sequenceOrder: idx + 1,
            addons: s.addons.map((a) => ({
              addonId: a.addonId,
              quantity: a.quantity || 1,
            })),
          })),
        },
      });
      onBooked?.(created);
      onClose?.();
    } catch (err) {
      const alternatives = err?.data?.error?.alternatives || err?.data?.alternatives;
      if (err?.status === 409) {
        setSubmitConflict({
          message: extractAppointmentErrMsg(err, 'This slot was just taken.'),
          alternatives: alternatives || null,
        });
        setSelectedSlot(null);
        slotsQuery.refetch();
      }
    }
  };

  const bookingSourceLabel =
    STAFF_BOOKING_SOURCE_OPTIONS.find((o) => o.value === bookingSource)?.label ||
    'Online Portal';

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isPortal ? 'Book an Appointment' : 'Create Appointment'}
        size="large"
        closeOnOverlayClick={!create.isPending}
        footer={
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <div className="text-xs text-[var(--text-muted)] hidden sm:flex items-center gap-2 min-w-0">
              {selectedServices.length > 0 ? (
                <span className="truncate">
                  {selectedServices.length} service{selectedServices.length > 1 ? 's' : ''} •{' '}
                  {formatDurationLabel(
                    selectedSlot?.totalDurationMinutes || totals.totalDuration,
                  )}{' '}
                  •{' '}
                  <strong className="text-[var(--text-primary)]">
                    {formatMoney(
                      availabilityData?.estimatedTotalAmount ?? totals.totalAmount,
                      currencyCode,
                    )}
                  </strong>
                </span>
              ) : (
                <span>Select services &amp; time slot to book</span>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
                Cancel
              </Button>
              <Button
                variant="primary"
                icon={Check}
                loading={create.isPending}
                disabled={!canSubmit}
                onClick={handleSubmitBooking}
              >
                Confirm Booking
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          {/* SECTION 1: Client, Branch & Source */}
          <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <User className="w-3.5 h-3.5 text-primary-500" />
              <span>{isPortal ? '1. Branch Selection' : '1. Client & Branch'}</span>
            </div>

            {!isPortal && (
              <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                <div className="flex-1 min-w-0">
                  <CustomSelector
                    label="Customer"
                    required
                    options={customerDropdownOptions}
                    value={selectedCustomer?.id || ''}
                    onChange={(val) => {
                      if (!val) {
                        setSelectedCustomer(null);
                        return;
                      }
                      const found =
                        customers.find((c) => c.id === val) ||
                        (selectedCustomer?.id === val ? selectedCustomer : null);
                      if (found) setSelectedCustomer(found);
                    }}
                    onSearchChange={setCustomerSearch}
                    disableClientFilter
                    isLoading={loadingCustomers}
                    placeholder="Select customer (latest 5 shown) or search..."
                    searchPlaceholder="Search customer by name, phone, email, or code..."
                  />
                </div>
                <Button
                  variant="secondary"
                  icon={UserPlus}
                  onClick={() => setQuickAddOpen(true)}
                  className="shrink-0"
                >
                  Quick-Add Customer
                </Button>
              </div>
            )}

            {selectedCustomer?.isBlocked && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>{selectedCustomer.fullName}</strong> is blocked and cannot book new appointments.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="p-1 rounded hover:bg-rose-500/15 cursor-pointer"
                  aria-label="Clear blocked customer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {selectedCustomer &&
              !selectedCustomer.isBlocked &&
              selectedCustomer.noShowRisk?.hasNoShowRisk && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-medium flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Advisory: {selectedCustomer.noShowRisk.recentNoShowCount} no-show(s) in the last{' '}
                      {selectedCustomer.noShowRisk.windowDays} days.
                    </span>
                  </div>
                  <NoShowRiskBadge risk={selectedCustomer.noShowRisk} />
                </div>
              )}

            <div className={`grid grid-cols-1 ${!isPortal ? 'sm:grid-cols-2' : ''} gap-3`}>
              <CustomSelector
                label="Branch"
                required
                options={branchOptions}
                value={branchId}
                onChange={(val) => {
                  setSelectedBranchId(val);
                  setSelectedServices([]);
                  setSelectedSlot(null);
                  setServiceSearch('');
                }}
                isClearable={false}
                placeholder="Select branch"
              />
              {!isPortal && (
                <CustomSelector
                  label="Booking Source"
                  options={STAFF_BOOKING_SOURCE_OPTIONS}
                  value={bookingSource}
                  onChange={setBookingSource}
                  isSearchable={false}
                  isClearable={false}
                />
              )}
            </div>

            {isPortal &&
              selectedBranchObj &&
              selectedBranchObj.onlineBookingEnabled === false && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-medium">
                  Online booking is currently paused for {selectedBranchObj.name}. Please contact the branch directly
                  {selectedBranchObj.branchContact?.phoneNumber
                    ? ` at ${selectedBranchObj.branchContact.phoneCountryCode || ''} ${selectedBranchObj.branchContact.phoneNumber}`
                    : ''}
                  .
                </div>
              )}
          </div>

          {/* SECTION 2: Services, Staff, Resources & Add-ons */}
          <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Layers className="w-3.5 h-3.5 text-primary-500" />
                <span>2. Services, Staff &amp; Add-ons</span>
              </div>
              {totals.addonExtMinutes > 0 && (
                <Badge variant="info" size="small">
                  +{totals.addonExtMinutes}m add-ons
                </Badge>
              )}
            </div>

            <CustomSelector
              label="Services"
              required
              isMulti
              hideMultiTags
              options={serviceDropdownOptions}
              value={selectedServices.map((s) => s.serviceId)}
              onChange={handleSyncServicesFromDropdown}
              onSearchChange={setServiceSearch}
              disableClientFilter
              isLoading={loadingServices}
              placeholder="Select services (latest 5 shown) or search..."
              searchPlaceholder="Search service by name..."
              disabled={!branchId}
            />

            {selectedServices.length > 0 && (
              <div className="space-y-2.5">
                {selectedServices.map((line, idx) => (
                  <ServiceConfigurationCard
                    key={`${line.serviceId}-${idx}`}
                    orgId={orgId}
                    branchId={branchId}
                    line={line}
                    index={idx}
                    totalLines={selectedServices.length}
                    isPortal={isPortal}
                    currencyCode={currencyCode}
                    onChangeStaff={(staffId, staffObj) => {
                      setSelectedServices((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                staffId,
                                staffName: staffObj?.fullName || '',
                                staffDurationOverride:
                                  staffObj?.durationOverrideMinutes ?? null,
                              }
                            : item,
                        ),
                      );
                      setSelectedSlot(null);
                    }}
                    onChangeResource={(resId) => {
                      setSelectedServices((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, preferredResourceId: resId } : item,
                        ),
                      );
                      setSelectedSlot(null);
                    }}
                    onToggleAddon={(addon) => handleToggleAddon(idx, addon)}
                    onQtyChange={(addonId, qty) =>
                      handleAddonQtyChange(idx, addonId, qty)
                    }
                    onMoveUp={() => {
                      if (idx === 0) return;
                      setSelectedServices((prev) => {
                        const next = [...prev];
                        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                        return next;
                      });
                      setSelectedSlot(null);
                    }}
                    onMoveDown={() => {
                      if (idx >= selectedServices.length - 1) return;
                      setSelectedServices((prev) => {
                        const next = [...prev];
                        [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                        return next;
                      });
                      setSelectedSlot(null);
                    }}
                    onRemove={() => {
                      setSelectedServices((prev) => prev.filter((_, i) => i !== idx));
                      setSelectedSlot(null);
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* SECTION 3: Date, Time Slots & Notes */}
          <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Calendar className="w-3.5 h-3.5 text-primary-500" />
              <span>3. Date, Available Slots &amp; Notes</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <DatePicker
                  label="Appointment Date"
                  value={appointmentDate}
                  minDate={todayStr}
                  maxYear={new Date().getFullYear() + 2}
                  onChange={(_, valStr) => {
                    if (valStr) {
                      setAppointmentDate(valStr);
                      setSelectedSlot(null);
                    }
                  }}
                />
              </div>
              <Button
                variant="secondary"
                icon={RefreshCw}
                disabled={selectedServices.length === 0 || !branchId}
                loading={slotsQuery.isFetching}
                onClick={() => slotsQuery.refetch()}
                className="shrink-0"
              >
                Refresh Slots
              </Button>
            </div>

            {selectedServices.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Add at least one service above to view real-time available time slots.
              </p>
            ) : availabilityError ? (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium">
                {availabilityError}
              </div>
            ) : slotsQuery.isFetching ? (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {[...Array(8)].map((_, i) => (
                  <Skeleton key={i} className="h-11 rounded-xl" />
                ))}
              </div>
            ) : availabilityData?.onlineBookingPaused ? (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-medium">
                {availabilityData.message}
              </div>
            ) : !availabilityData?.slots?.length ? (
              <EmptyState
                title="No available time slots"
                description={
                  availabilityData?.message ||
                  'No open slots satisfy staff schedules, leave, operating hours, and required resources on this date.'
                }
              />
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-[var(--text-muted)]">
                  {availabilityData.slots.length} available slot(s) in{' '}
                  <strong>{availabilityData.timezone}</strong>:
                </p>
                <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1">
                  {groupedSlots.map((group) => (
                    <div key={group.key} className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        {group.label}
                      </p>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {group.items.map((slot) => {
                          const active = selectedSlot?.startTime === slot.startTime;
                          return (
                            <button
                              key={slot.startTime}
                              type="button"
                              onClick={() => setSelectedSlot(slot)}
                              className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                                active
                                  ? 'border-primary-500 bg-primary-500 text-white font-bold shadow-sm'
                                  : 'border-[var(--border-color)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-primary-500/60'
                              }`}
                            >
                              <div className="text-sm font-bold">{slot.startTime}</div>
                              <div
                                className={`text-[11px] ${
                                  active ? 'text-white/80' : 'text-[var(--text-muted)]'
                                }`}
                              >
                                to {slot.endTime}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Textarea
              label="Appointment Notes (Optional)"
              placeholder="e.g. Customer requested extra gentle scalp massage or sensitive skin formula..."
              rows={2}
              maxLength={500}
              showCharCount
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* SECTION 4: Live Booking Preview (Bottom Preview Panel) */}
          <div className="p-4 rounded-2xl border border-primary-500/30 bg-primary-500/5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Booking Preview</span>
              </div>
              <Badge variant={canSubmit ? 'success' : 'neutral'} size="small">
                {canSubmit ? 'Ready to Confirm' : 'Incomplete Details'}
              </Badge>
            </div>

            {submitConflict && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
                <p className="text-xs font-bold text-rose-500">{submitConflict.message}</p>
                {submitConflict.alternatives?.sameStaffNextSlots?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-xs text-[var(--text-muted)]">Next available slots:</span>
                    {submitConflict.alternatives.sameStaffNextSlots.map((alt) => (
                      <button
                        key={alt.startTime}
                        type="button"
                        onClick={() => {
                          setSelectedSlot(alt);
                          setSubmitConflict(null);
                        }}
                        className="px-2 py-0.5 rounded-lg bg-[var(--bg-card)] border border-primary-500/40 text-xs font-semibold text-primary-500 cursor-pointer"
                      >
                        {alt.startTime} – {alt.endTime}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {!isPortal && (
                <div className="min-w-0">
                  <span className="text-[var(--text-muted)]">Customer</span>
                  <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5 truncate">
                    {selectedCustomer?.fullName || 'Not selected'}
                  </p>
                  {selectedCustomer && (
                    <p className="text-[var(--text-muted)] truncate">
                      {selectedCustomer.phoneNumber ||
                        selectedCustomer.email ||
                        selectedCustomer.customerCode}
                    </p>
                  )}
                </div>
              )}

              <div className="min-w-0">
                <span className="text-[var(--text-muted)]">Branch &amp; Channel</span>
                <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5 flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                  <span className="truncate">{selectedBranchObj?.name || 'Not selected'}</span>
                </p>
                <p className="text-[var(--text-muted)] truncate">{bookingSourceLabel}</p>
              </div>

              <div className="min-w-0">
                <span className="text-[var(--text-muted)]">Date &amp; Time</span>
                <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                  {appointmentDate}
                </p>
                <p className="text-[var(--text-muted)]">
                  {selectedSlot
                    ? `${selectedSlot.startTime} – ${selectedSlot.endTime}`
                    : 'Select a slot above'}
                </p>
              </div>

              <div className="min-w-0">
                <span className="text-[var(--text-muted)]">Estimated Total</span>
                <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                  {formatMoney(
                    availabilityData?.estimatedTotalAmount ?? totals.totalAmount,
                    currencyCode,
                  )}
                </p>
                <p className="text-[var(--text-muted)]">
                  {selectedServices.length} service(s) •{' '}
                  {formatDurationLabel(
                    selectedSlot?.totalDurationMinutes || totals.totalDuration,
                  )}
                </p>
              </div>
            </div>

            {selectedSlot?.lineItems?.length > 0 && (
              <div className="pt-2.5 border-t border-primary-500/20 space-y-1.5 text-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Scheduled Timeline &amp; Auto-Allocated Resources
                </p>
                {selectedSlot.lineItems.map((li) => (
                  <div
                    key={li.sequenceOrder}
                    className="flex flex-wrap items-center justify-between gap-2 py-1 border-b last:border-b-0 border-[var(--border-color)]"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {li.sequenceOrder}. {li.serviceName}
                      </span>{' '}
                      <span className="text-[var(--text-muted)]">with {li.staffName}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-medium">
                        {li.startTime} – {li.endTime}
                      </span>
                      {li.resources?.map((r) => (
                        <Badge key={r.resourceId} variant="info" size="small">
                          {r.resourceLabel}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {!isPortal && (
        <QuickAddCustomerModal
          isOpen={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          branches={branchList}
          defaultBranchId={branchId}
          orgId={orgId}
          onCreated={(created) => {
            setSelectedCustomer({
              ...created,
              isBlocked: false,
              noShowRisk: { recentNoShowCount: 0, hasNoShowRisk: false },
            });
          }}
        />
      )}
    </>
  );
}

export default function CreateAppointmentWizardModal({
  isOpen,
  onClose,
  orgId,
  defaultBranchId = '',
  mode = 'staff',
  onBooked,
}) {
  if (!isOpen) return null;
  return (
    <CreateAppointmentFormContent
      key={`${mode}-${defaultBranchId || 'auto'}`}
      isOpen={isOpen}
      onClose={onClose}
      orgId={orgId}
      defaultBranchId={defaultBranchId}
      mode={mode}
      onBooked={onBooked}
    />
  );
}
