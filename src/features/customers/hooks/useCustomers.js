import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../config/queryClient';
import { useAuth } from '../../auth/hooks/useAuth';
import { toast } from '../../../components/shared/Toast';
import * as api from '../api/customersApi';

function extractErrMsg(err, fallback) {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

export function useCustomersList(params = {}, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.list(orgId, params),
    queryFn: () => api.listCustomers(params, orgId),
    enabled: Boolean(orgId),
  });
}

export function useCustomerDetail(id, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.detail(orgId, id),
    queryFn: () => api.getCustomer(id, orgId),
    enabled: Boolean(orgId && id),
  });
}

export function useDuplicateCheck(params = {}, orgIdOverride, options = {}) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const hasInput = Boolean(params?.email?.trim() || params?.phoneNumber?.trim());
  return useQuery({
    queryKey: queryKeys.customers.duplicateCheck(orgId, params),
    queryFn: () => api.duplicateCheckCustomers(params, orgId),
    enabled: Boolean(orgId && hasInput && (options.enabled ?? true)),
  });
}

export function useCustomerTagSuggestions(q = '', orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.tagSuggestions(orgId, q),
    queryFn: () => api.suggestCustomerTags(q, 20, orgId),
    enabled: Boolean(orgId),
  });
}

export function useCustomerMergePreview(survivingId, mergedId, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.mergePreview(orgId, survivingId, mergedId),
    queryFn: () => api.previewCustomerMerge(survivingId, mergedId, orgId),
    enabled: Boolean(orgId && survivingId && mergedId && survivingId !== mergedId),
  });
}

export function useCustomerMutations(orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const qc = useQueryClient();

  const invalidateAll = (customerId) => {
    qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    if (customerId && orgId) {
      qc.invalidateQueries({ queryKey: queryKeys.customers.detail(orgId, customerId) });
    }
  };

  const quickAdd = useMutation({
    mutationFn: (payload) => api.quickAddCustomer(payload, orgId),
    onSuccess: (created) => {
      invalidateAll(created?.id);
      toast.success(`Customer ${created?.fullName || ''} registered.`);
    },
    onError: (err) => {
      toast.error(extractErrMsg(err, 'Failed to quick-add customer'));
    },
  });

  const create = useMutation({
    mutationFn: (payload) => api.createCustomer(payload, orgId),
    onSuccess: (created) => {
      invalidateAll(created?.id);
      toast.success(`Customer ${created?.fullName || ''} created (${created?.customerCode || ''}).`);
    },
    onError: (err) => {
      toast.error(extractErrMsg(err, 'Failed to create customer'));
    },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }) => api.updateCustomer(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.id);
      toast.success('Customer profile updated.');
    },
    onError: (err) => {
      toast.error(extractErrMsg(err, 'Failed to update customer profile'));
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, payload }) => api.updateCustomerStatus(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.id);
      toast.success('Customer status updated.');
    },
    onError: (err) => {
      toast.error(extractErrMsg(err, 'Failed to update customer status'));
    },
  });

  const remove = useMutation({
    mutationFn: (id) => api.deleteCustomer(id, orgId),
    onSuccess: () => {
      invalidateAll();
      toast.success('Customer record archived.');
    },
    onError: (err) => {
      toast.error(extractErrMsg(err, 'Unable to delete customer record'));
    },
  });

  const addAddress = useMutation({
    mutationFn: ({ customerId, payload }) => api.createCustomerAddress(customerId, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.customerId);
      toast.success('Address added.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to add address')),
  });

  const updateAddress = useMutation({
    mutationFn: ({ customerId, addressId, payload }) =>
      api.updateCustomerAddress(customerId, addressId, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.customerId);
      toast.success('Address updated.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to update address')),
  });

  const removeAddress = useMutation({
    mutationFn: ({ customerId, addressId }) =>
      api.deleteCustomerAddress(customerId, addressId, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.customerId);
      toast.success('Address removed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to remove address')),
  });

  const savePreferences = useMutation({
    mutationFn: ({ customerId, payload }) =>
      api.upsertCustomerPreferences(customerId, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.customerId);
      toast.success('Preferences saved.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to save preferences')),
  });

  const addNote = useMutation({
    mutationFn: ({ customerId, payload }) => api.createCustomerNote(customerId, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.customerId);
      toast.success('Note added to timeline.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to add note')),
  });

  const addTag = useMutation({
    mutationFn: ({ customerId, payload }) => api.addCustomerTag(customerId, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.customerId);
      toast.success('Tag added.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to add tag')),
  });

  const removeTag = useMutation({
    mutationFn: ({ customerId, tagId }) => api.removeCustomerTag(customerId, tagId, orgId),
    onSuccess: (_, vars) => {
      invalidateAll(vars.customerId);
      toast.success('Tag removed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to remove tag')),
  });

  const sendEmailVerify = useMutation({
    mutationFn: (id) => api.sendCustomerEmailVerification(id, orgId),
    onSuccess: (res) => {
      toast.success(
        res?.deliveryMode === 'smtp'
          ? 'Verification email sent to customer.'
          : 'Verification token generated (sandbox log mode).',
      );
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to send verification email')),
  });

  const confirmEmailVerify = useMutation({
    mutationFn: (token) => api.confirmCustomerEmailVerification(token, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      toast.success('Customer email marked as verified.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to confirm verification token')),
  });

  const sendPhoneVerify = useMutation({
    mutationFn: (id) => api.sendCustomerPhoneVerification(id, orgId),
    onSuccess: () => {
      toast.success('Phone OTP generated (sandbox mode until SMS gateway is configured).');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to send phone OTP')),
  });

  const confirmPhoneVerify = useMutation({
    mutationFn: ({ id, otp }) => api.confirmCustomerPhoneVerification(id, otp, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      toast.success('Customer phone marked as verified.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Invalid or expired phone OTP')),
  });

  const mergeCustomers = useMutation({
    mutationFn: (payload) => api.executeCustomerMerge(payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.survivingCustomerId);
      toast.success('Customer profiles merged successfully.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Merge failed')),
  });

  return {
    quickAdd,
    create,
    update,
    updateStatus,
    remove,
    addAddress,
    updateAddress,
    removeAddress,
    savePreferences,
    addNote,
    addTag,
    removeTag,
    sendEmailVerify,
    confirmEmailVerify,
    sendPhoneVerify,
    confirmPhoneVerify,
    mergeCustomers,
  };
}

export function usePortalProfile() {
  const { user } = useAuth();
  const orgId = user?.organizationId;
  const qc = useQueryClient();

  const profileQuery = useQuery({
    queryKey: queryKeys.customers.portalProfile(orgId),
    queryFn: api.getPortalProfile,
    enabled: Boolean(orgId),
    retry: false,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: queryKeys.customers.portalProfile(orgId) });

  const updateProfile = useMutation({
    mutationFn: api.updatePortalProfile,
    onSuccess: () => {
      invalidate();
      toast.success('Your profile has been updated.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to update profile')),
  });

  const uploadPhoto = useMutation({
    mutationFn: api.uploadPortalPhoto,
    onSuccess: () => {
      invalidate();
      toast.success('Profile photo updated.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to upload photo')),
  });

  const addAddress = useMutation({
    mutationFn: api.createPortalAddress,
    onSuccess: () => {
      invalidate();
      toast.success('Address saved.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to save address')),
  });

  const updateAddress = useMutation({
    mutationFn: ({ addressId, payload }) => api.updatePortalAddress(addressId, payload),
    onSuccess: () => {
      invalidate();
      toast.success('Address updated.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to update address')),
  });

  const removeAddress = useMutation({
    mutationFn: api.deletePortalAddress,
    onSuccess: () => {
      invalidate();
      toast.success('Address removed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to delete address')),
  });

  return {
    profileQuery,
    updateProfile,
    uploadPhoto,
    addAddress,
    updateAddress,
    removeAddress,
  };
}

// ==================== Module 16 Customer CRM Hooks ====================

export function useCustomerTimeline(customerId, params = {}, orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.timeline(orgId, customerId, params),
    queryFn: () => api.getCustomerTimeline(customerId, params, orgId),
    enabled: Boolean(orgId && customerId && enabled),
  });
}

export function useCustomerFavorites(customerId, orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.favorites(orgId, customerId),
    queryFn: () => api.getCustomerFavorites(customerId, orgId),
    enabled: Boolean(orgId && customerId && enabled),
  });
}

export function useCustomerMetrics(customerId, orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.metrics(orgId, customerId),
    queryFn: () => api.getCustomerMetrics(customerId, orgId),
    enabled: Boolean(orgId && customerId && enabled),
  });
}

export function useCrmSegmentsList(params = {}, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.segments(orgId, params),
    queryFn: () => api.listCrmSegments(params, orgId),
    enabled: Boolean(orgId),
  });
}

export function useCrmSegmentDetail(segmentId, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.segmentDetail(orgId, segmentId),
    queryFn: () => api.getCrmSegment(segmentId, orgId),
    enabled: Boolean(orgId && segmentId),
  });
}

export function useCrmSegmentMembers(segmentId, params = {}, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.segmentMembers(orgId, segmentId, params),
    queryFn: () => api.listCrmSegmentMembers(segmentId, params, orgId),
    enabled: Boolean(orgId && segmentId),
  });
}

export function useQuarantinedRefunds(params = {}, orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.customers.quarantineRefunds(orgId, params),
    queryFn: () => api.listQuarantinedRefunds(params, orgId),
    enabled: Boolean(orgId && enabled),
  });
}

export function useCrmMutations(orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const qc = useQueryClient();

  const invalidateCrm = (customerId, segmentId) => {
    qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    if (customerId && orgId) {
      qc.invalidateQueries({ queryKey: queryKeys.customers.favorites(orgId, customerId) });
      qc.invalidateQueries({ queryKey: queryKeys.customers.metrics(orgId, customerId) });
    }
    if (segmentId && orgId) {
      qc.invalidateQueries({ queryKey: queryKeys.customers.segmentDetail(orgId, segmentId) });
    }
  };

  const addFavorite = useMutation({
    mutationFn: ({ customerId, payload }) => api.addCustomerFavorite(customerId, payload, orgId),
    onSuccess: (_, { customerId }) => {
      invalidateCrm(customerId);
      toast.success('Favorite added.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to add favorite')),
  });

  const confirmSuggestion = useMutation({
    mutationFn: ({ customerId, favoriteId }) =>
      api.confirmCustomerFavoriteSuggestion(customerId, favoriteId, orgId),
    onSuccess: (_, { customerId }) => {
      invalidateCrm(customerId);
      toast.success('Suggested favorite confirmed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to confirm suggestion')),
  });

  const dismissSuggestion = useMutation({
    mutationFn: ({ customerId, favoriteId }) =>
      api.dismissCustomerFavoriteSuggestion(customerId, favoriteId, orgId),
    onSuccess: (_, { customerId }) => {
      invalidateCrm(customerId);
      toast.success('Suggestion dismissed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to dismiss suggestion')),
  });

  const removeFavorite = useMutation({
    mutationFn: ({ customerId, favoriteId }) =>
      api.removeCustomerFavorite(customerId, favoriteId, orgId),
    onSuccess: (_, { customerId }) => {
      invalidateCrm(customerId);
      toast.success('Favorite removed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to remove favorite')),
  });

  const reconcileMetrics = useMutation({
    mutationFn: (customerId) => api.recalculateCustomerMetrics(customerId, orgId),
    onSuccess: (res, customerId) => {
      invalidateCrm(customerId);
      toast.success(
        res?.hadMismatch
          ? 'Customer lifetime metrics reconciled and updated.'
          : 'Lifetime metrics verified accurate.',
      );
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to reconcile metrics')),
  });

  const createSegment = useMutation({
    mutationFn: (payload) => api.createCrmSegment(payload, orgId),
    onSuccess: () => {
      invalidateCrm();
      toast.success('Customer segment created.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to create segment')),
  });

  const updateSegment = useMutation({
    mutationFn: ({ segmentId, payload }) => api.updateCrmSegment(segmentId, payload, orgId),
    onSuccess: (_, { segmentId }) => {
      invalidateCrm(null, segmentId);
      toast.success('Customer segment updated.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to update segment')),
  });

  const recalculateSegment = useMutation({
    mutationFn: (segmentId) => api.recalculateCrmSegment(segmentId, orgId),
    onSuccess: (res, segmentId) => {
      invalidateCrm(null, segmentId);
      if (res?.needsReview) {
        toast.warning('Segment flagged for review because one or more rule fields need attention.');
      } else {
        toast.success(`Segment recalculated (${res?.computedSize ?? 0} matching customers).`);
      }
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to recalculate segment')),
  });

  const deleteSegment = useMutation({
    mutationFn: (segmentId) => api.deleteCrmSegment(segmentId, orgId),
    onSuccess: () => {
      invalidateCrm();
      toast.success('Segment removed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to delete segment')),
  });

  const addSegmentMembers = useMutation({
    mutationFn: ({ segmentId, customerIds }) =>
      api.addCrmSegmentMembers(segmentId, customerIds, orgId),
    onSuccess: (res, { segmentId }) => {
      invalidateCrm(null, segmentId);
      toast.success(`Added ${res?.addedCount ?? 0} customer(s) to segment.`);
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to add customers to segment')),
  });

  const removeSegmentMember = useMutation({
    mutationFn: ({ segmentId, customerId }) =>
      api.removeCrmSegmentMember(segmentId, customerId, orgId),
    onSuccess: (_, { segmentId }) => {
      invalidateCrm(null, segmentId);
      toast.success('Customer removed from segment.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to remove customer from segment')),
  });

  const resolveQuarantine = useMutation({
    mutationFn: ({ quarantineId, payload }) =>
      api.resolveQuarantinedRefund(quarantineId, payload, orgId),
    onSuccess: () => {
      invalidateCrm();
      toast.success('Quarantined refund resolved and metrics updated.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to resolve quarantined refund')),
  });

  return {
    addFavorite,
    confirmSuggestion,
    dismissSuggestion,
    removeFavorite,
    reconcileMetrics,
    createSegment,
    updateSegment,
    recalculateSegment,
    deleteSegment,
    addSegmentMembers,
    removeSegmentMember,
    resolveQuarantine,
  };
}

export function usePortalCrm(params = {}, enabled = true) {
  const { user } = useAuth();
  const orgId = user?.organizationId;
  const qc = useQueryClient();

  const timelineQuery = useQuery({
    queryKey: queryKeys.customers.portalTimeline(orgId, params),
    queryFn: () => api.getPortalCrmTimeline(params),
    enabled: Boolean(orgId && enabled),
    retry: false,
  });

  const favoritesQuery = useQuery({
    queryKey: queryKeys.customers.portalFavorites(orgId),
    queryFn: api.getPortalCrmFavorites,
    enabled: Boolean(orgId && enabled),
    retry: false,
  });

  const summaryQuery = useQuery({
    queryKey: queryKeys.customers.portalSummary(orgId),
    queryFn: api.getPortalCrmSummary,
    enabled: Boolean(orgId && enabled),
    retry: false,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: queryKeys.customers.portalFavorites(orgId) });
    qc.invalidateQueries({ queryKey: queryKeys.customers.portalSummary(orgId) });
    qc.invalidateQueries({ queryKey: queryKeys.customers.all });
  };

  const addFavorite = useMutation({
    mutationFn: api.addPortalCrmFavorite,
    onSuccess: () => {
      invalidate();
      toast.success('Favorite saved.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to save favorite')),
  });

  const confirmSuggestion = useMutation({
    mutationFn: api.confirmPortalCrmSuggestion,
    onSuccess: () => {
      invalidate();
      toast.success('Favorite confirmed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to confirm favorite')),
  });

  const dismissSuggestion = useMutation({
    mutationFn: api.dismissPortalCrmSuggestion,
    onSuccess: () => {
      invalidate();
      toast.success('Suggestion dismissed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to dismiss suggestion')),
  });

  const removeFavorite = useMutation({
    mutationFn: api.removePortalCrmFavorite,
    onSuccess: () => {
      invalidate();
      toast.success('Favorite removed.');
    },
    onError: (err) => toast.error(extractErrMsg(err, 'Failed to remove favorite')),
  });

  return {
    timelineQuery,
    favoritesQuery,
    summaryQuery,
    addFavorite,
    confirmSuggestion,
    dismissSuggestion,
    removeFavorite,
  };
}
