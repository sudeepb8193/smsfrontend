import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Check, Plus, Scissors, Sparkles, Trash2, UserCheck, X } from 'lucide-react';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import CustomSelector from '../../../components/shared/CustomSelector';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import Skeleton from '../../../components/shared/Skeleton';
import { Modal } from '../../../components/shared/Modal';
import ConfirmDialog from '../../../components/shared/ConfirmDialog';
import {
  getPortalFavoriteTargets,
  lookupServices,
  lookupStaff,
} from '../api/customersApi';
import {
  useCustomerFavorites,
  useCrmMutations,
  usePortalCrm,
} from '../hooks/useCustomers';

export function CustomerFavoritesTab({
  mode = 'staff',
  customerId,
  orgId,
  canManage = false,
}) {
  const isPortal = mode === 'portal';
  const staffFavsQuery = useCustomerFavorites(customerId, orgId, !isPortal);
  const staffMutations = useCrmMutations(orgId);
  const portalCrm = usePortalCrm({}, isPortal);

  const favData = isPortal ? portalCrm.favoritesQuery.data : staffFavsQuery.data;
  const isLoading = isPortal ? portalCrm.favoritesQuery.isLoading : staffFavsQuery.isLoading;
  const isError = isPortal ? portalCrm.favoritesQuery.isError : staffFavsQuery.isError;
  const error = isPortal ? portalCrm.favoritesQuery.error : staffFavsQuery.error;
  const refetch = isPortal ? portalCrm.favoritesQuery.refetch : staffFavsQuery.refetch;

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [favoriteType, setFavoriteType] = useState('service');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const portalTargetsQuery = useQuery({
    queryKey: ['portalFavoriteTargets', orgId],
    queryFn: getPortalFavoriteTargets,
    enabled: Boolean(isPortal && addModalOpen),
  });

  const staffServicesQuery = useQuery({
    queryKey: ['crmFavoriteServicesLookup', orgId],
    queryFn: () => lookupServices(orgId),
    enabled: Boolean(!isPortal && addModalOpen && orgId),
  });

  const staffStylistsQuery = useQuery({
    queryKey: ['crmFavoriteStaffLookup', orgId],
    queryFn: () => lookupStaff(undefined, orgId),
    enabled: Boolean(!isPortal && addModalOpen && orgId),
  });

  const serviceOptions = isPortal
    ? (portalTargetsQuery.data?.services || []).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.baseDurationMinutes} min)`,
      }))
    : (
        staffServicesQuery.data?.items ||
        staffServicesQuery.data?.data ||
        staffServicesQuery.data ||
        []
      ).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.baseDurationMinutes || 30} min)`,
      }));

  const staffOptions = isPortal
    ? (portalTargetsQuery.data?.staff || []).map((st) => ({
        value: st.id,
        label: st.fullName,
      }))
    : (
        staffStylistsQuery.data?.items ||
        staffStylistsQuery.data?.staff ||
        staffStylistsQuery.data ||
        []
      ).map((st) => ({
        value: st.id,
        label: st.fullName,
      }));

  const handleOpenAdd = () => {
    setFavoriteType('service');
    setSelectedServiceId('');
    setSelectedStaffId('');
    setFormErrors({});
    setServerError('');
    setAddModalOpen(true);
  };

  const handleSaveFavorite = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErr = {};
    if (favoriteType === 'service' && !selectedServiceId) {
      nextErr.serviceId = 'Please select an active service';
    }
    if (favoriteType === 'staff' && !selectedStaffId) {
      nextErr.staffId = 'Please select an active stylist or staff member';
    }
    if (Object.keys(nextErr).length > 0) {
      setFormErrors(nextErr);
      return;
    }

    const payload =
      favoriteType === 'service'
        ? { favoriteType: 'service', serviceId: selectedServiceId }
        : { favoriteType: 'staff', staffId: selectedStaffId };

    try {
      if (isPortal) {
        await portalCrm.addFavorite.mutateAsync(payload);
      } else {
        await staffMutations.addFavorite.mutateAsync({ customerId, payload });
      }
      setAddModalOpen(false);
    } catch (err) {
      setServerError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Failed to save favorite.',
      );
    }
  };

  const handleConfirmSuggestion = async (favoriteId) => {
    if (isPortal) {
      await portalCrm.confirmSuggestion.mutateAsync(favoriteId);
    } else {
      await staffMutations.confirmSuggestion.mutateAsync({ customerId, favoriteId });
    }
  };

  const handleDismissSuggestion = async (favoriteId) => {
    if (isPortal) {
      await portalCrm.dismissSuggestion.mutateAsync(favoriteId);
    } else {
      await staffMutations.dismissSuggestion.mutateAsync({ customerId, favoriteId });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    if (isPortal) {
      await portalCrm.removeFavorite.mutateAsync(deleteTarget.id);
    } else {
      await staffMutations.removeFavorite.mutateAsync({
        customerId,
        favoriteId: deleteTarget.id,
      });
    }
    setDeleteTarget(null);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorMessage
        title="Unable to load favorites"
        message={error?.response?.data?.error?.message || error?.message || 'Error loading favorites'}
        onRetry={() => refetch()}
      />
    );
  }

  const services = favData?.services || [];
  const staff = favData?.staff || [];
  const suggestions = favData?.suggestions || [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Preferred Services & Stylists
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Confirmed favorites guide quick counter bookings and personalized self-service recommendations.
          </p>
        </div>
        {canManage && (
          <Button type="button" size="small" icon={Plus} onClick={handleOpenAdd}>
            Add Favorite
          </Button>
        )}
      </div>

      {suggestions.length > 0 && (
        <Card className="border-primary-500/30 bg-primary-500/5">
          <div className="flex items-center gap-2 text-xs font-bold text-primary-500 mb-3">
            <Sparkles size={14} />
            <span>Suggested Favorites from Frequent Visits ({suggestions.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestions.map((item) => {
              const title =
                item.favoriteType === 'service'
                  ? item.service?.name
                  : item.staff?.fullName;
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Booked {item.bookingFrequencyCount} time(s) • Pending Confirmation
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="small"
                        variant="outline"
                        icon={Check}
                        onClick={() => handleConfirmSuggestion(item.id)}
                      >
                        Confirm
                      </Button>
                      <Button
                        type="button"
                        size="small"
                        variant="ghost"
                        icon={X}
                        onClick={() => handleDismissSuggestion(item.id)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title={`Favorite Services (${services.length})`}>
          {services.length === 0 ? (
            <EmptyState
              icon={Scissors}
              title="No favorite services saved"
              description="Pin preferred salon treatments for faster reception booking."
              className="py-6"
            />
          ) : (
            <div className="space-y-2.5">
              {services.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-[var(--border-color)] flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {item.service?.name || 'Service'}
                      </span>
                      {item.isDiscontinued ? (
                        <Badge variant="danger" size="small" icon={AlertCircle}>
                          Discontinued
                        </Badge>
                      ) : item.isUnavailable ? (
                        <Badge variant="warning" size="small">
                          Inactive
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {item.service?.baseDurationMinutes || 0} min •{' '}
                      {item.source === 'auto_suggested' ? 'Confirmed Suggestion' : 'Manual Favorite'}
                    </p>
                  </div>
                  {canManage && (
                    <Button
                      type="button"
                      size="small"
                      variant="ghost"
                      icon={Trash2}
                      onClick={() =>
                        setDeleteTarget({
                          id: item.id,
                          name: item.service?.name || 'favorite service',
                        })
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title={`Favorite Stylists & Staff (${staff.length})`}>
          {staff.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title="No favorite staff saved"
              description="Pin preferred stylists or therapists to honor client preferences."
              className="py-6"
            />
          ) : (
            <div className="space-y-2.5">
              {staff.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-[var(--border-color)] flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {item.staff?.fullName || 'Stylist'}
                      </span>
                      {item.isUnavailable && (
                        <Badge variant="warning" size="small" icon={AlertCircle}>
                          Unavailable / Departed
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {item.staff?.employeeCode || 'Staff'} •{' '}
                      {item.source === 'auto_suggested' ? 'Confirmed Suggestion' : 'Manual Favorite'}
                    </p>
                  </div>
                  {canManage && (
                    <Button
                      type="button"
                      size="small"
                      variant="ghost"
                      icon={Trash2}
                      onClick={() =>
                        setDeleteTarget({
                          id: item.id,
                          name: item.staff?.fullName || 'favorite stylist',
                        })
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Customer Favorite"
        size="small"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-favorite-form"
              loading={
                isPortal
                  ? portalCrm.addFavorite.isPending
                  : staffMutations.addFavorite.isPending
              }
            >
              Save Favorite
            </Button>
          </div>
        }
      >
        <form id="add-favorite-form" onSubmit={handleSaveFavorite} className="space-y-4">
          {serverError && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
              {serverError}
            </div>
          )}

          <CustomSelector
            label="Favorite Type"
            value={favoriteType}
            onChange={(val) => {
              setFavoriteType(val);
              setFormErrors({});
            }}
            options={[
              { value: 'service', label: 'Service Treatment' },
              { value: 'staff', label: 'Stylist / Service Staff' },
            ]}
          />

          {favoriteType === 'service' ? (
            <CustomSelector
              label="Select Service"
              value={selectedServiceId}
              onChange={(val) => {
                setSelectedServiceId(val);
                setFormErrors((p) => ({ ...p, serviceId: '' }));
              }}
              placeholder="Choose a salon service..."
              options={serviceOptions}
              error={formErrors.serviceId}
            />
          ) : (
            <CustomSelector
              label="Select Stylist / Staff"
              value={selectedStaffId}
              onChange={(val) => {
                setSelectedStaffId(val);
                setFormErrors((p) => ({ ...p, staffId: '' }));
              }}
              placeholder="Choose a stylist..."
              options={staffOptions}
              error={formErrors.staffId}
            />
          )}
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Remove Favorite"
        message={`Remove "${deleteTarget?.name}" from saved favorites? Removed favorites will also be suppressed from future automatic suggestions unless manually re-added.`}
        confirmText="Remove Favorite"
        variant="danger"
        loading={
          isPortal
            ? portalCrm.removeFavorite.isPending
            : staffMutations.removeFavorite.isPending
        }
      />
    </div>
  );
}
