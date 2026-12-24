import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../config/queryClient';
import { useAuth } from '../../auth/hooks/useAuth';
import { toast } from '../../../components/shared/Toast';
import * as api from '../api/appointmentsApi';
import { extractAppointmentErrMsg } from '../utils/appointmentConstants';

export function useAppointmentsSummary(branchId, orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.summary(orgId, branchId),
    queryFn: () => api.getAppointmentsSummary({ branchId }, orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useAppointmentsList(params = {}, orgIdOverride, options = {}) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.list(orgId, params),
    queryFn: () => api.listAppointments(params, orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
    placeholderData: (prev) => prev,
  });
}

export function useMyAppointments(params = {}, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.my(orgId, params),
    queryFn: () => api.listMyAppointments(params, orgId),
    enabled: Boolean(orgId),
    placeholderData: (prev) => prev,
  });
}

export function useAppointmentDetail(id, orgIdOverride, isPortal = false) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: isPortal
      ? queryKeys.appointments.portalDetail(orgId, id)
      : queryKeys.appointments.detail(orgId, id),
    queryFn: () =>
      isPortal ? api.getPortalAppointmentDetail(id, orgId) : api.getAppointmentDetail(id, orgId),
    enabled: Boolean(orgId && id),
  });
}

export function useAppointmentPolicies(branchId, orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.policies(orgId, branchId),
    queryFn: () => api.getAppointmentPolicies(branchId, orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useBookingCustomers(search = '', orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const trimmed = typeof search === 'string' ? search.trim() : '';
  const limit = trimmed ? 15 : 5;
  return useQuery({
    queryKey: queryKeys.appointments.contextCustomers(orgId, `${trimmed}:${limit}`),
    queryFn: () => api.searchBookingCustomers({ search: trimmed, limit }, orgId),
    enabled: Boolean(orgId) && enabled,
    placeholderData: (prev) => prev,
  });
}

export function useBookingServices(params = {}, orgIdOverride, isPortal = false, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const trimmedSearch = typeof params?.search === 'string' ? params.search.trim() : '';
  const normalizedParams = {
    ...params,
    search: trimmedSearch || undefined,
    limit: params?.limit ?? (trimmedSearch ? 15 : 5),
  };
  return useQuery({
    queryKey: queryKeys.appointments.contextServices(orgId, {
      ...normalizedParams,
      isPortal,
    }),
    queryFn: () =>
      isPortal
        ? api.getPortalServices(normalizedParams, orgId)
        : api.getBookingServices(normalizedParams, orgId),
    enabled: Boolean(orgId && params?.branchId) && enabled,
    placeholderData: (prev) => prev,
  });
}

export function useBookingStaff(params = {}, orgIdOverride, isPortal = false, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.contextStaff(orgId, { ...params, isPortal }),
    queryFn: () =>
      isPortal ? api.getPortalStaff(params, orgId) : api.getBookingStaff(params, orgId),
    enabled: Boolean(orgId && params?.branchId && params?.serviceId) && enabled,
  });
}

export function useBookingAddons(params = {}, orgIdOverride, isPortal = false, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.contextAddons(orgId, { ...params, isPortal }),
    queryFn: () =>
      isPortal ? api.getPortalAddons(params, orgId) : api.getBookingAddons(params, orgId),
    enabled: Boolean(orgId && params?.branchId && params?.serviceId) && enabled,
  });
}

export function useBookingResources(params = {}, orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.contextResources(orgId, params),
    queryFn: () => api.getBookingResources(params, orgId),
    enabled: Boolean(orgId && params?.branchId && params?.serviceId) && enabled,
  });
}

export function usePortalBranches(orgIdOverride, enabled = true) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.portalBranches(orgId),
    queryFn: () => api.getPortalBranches(orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function usePortalAppointments(params = {}, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.appointments.portalList(orgId, params),
    queryFn: () => api.listPortalAppointments(params, orgId),
    enabled: Boolean(orgId),
    placeholderData: (prev) => prev,
  });
}

export function useAppointmentFilterLookups(branchId, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;

  const branchesQuery = useQuery({
    queryKey: ['appointments', 'lookupBranches', orgId || 'no-org'],
    queryFn: () => api.lookupBranches(orgId),
    enabled: Boolean(orgId),
    staleTime: 5 * 60 * 1000,
  });

  const staffQuery = useQuery({
    queryKey: ['appointments', 'lookupStaff', orgId || 'no-org', branchId || 'all'],
    queryFn: () => api.lookupBranchStaff(branchId, orgId),
    enabled: Boolean(orgId),
    staleTime: 2 * 60 * 1000,
  });

  const servicesQuery = useQuery({
    queryKey: ['appointments', 'lookupServices', orgId || 'no-org'],
    queryFn: () => api.lookupOrgServices(orgId),
    enabled: Boolean(orgId),
    staleTime: 5 * 60 * 1000,
  });

  return {
    branches: branchesQuery.data?.items || branchesQuery.data?.data || branchesQuery.data || [],
    staff: staffQuery.data?.items || staffQuery.data?.data || staffQuery.data || [],
    services: servicesQuery.data?.items || servicesQuery.data?.data || servicesQuery.data || [],
  };
}

export function useAppointmentMutations(orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const qc = useQueryClient();

  const invalidateAll = (appointmentId) => {
    qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
    qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    if (appointmentId && orgId) {
      qc.invalidateQueries({ queryKey: queryKeys.appointments.detail(orgId, appointmentId) });
      qc.invalidateQueries({ queryKey: queryKeys.appointments.portalDetail(orgId, appointmentId) });
    }
  };

  const checkSlots = useMutation({
    mutationFn: ({ payload, isPortal }) =>
      isPortal
        ? api.checkPortalAvailableSlots(payload, orgId)
        : api.checkAvailableSlots(payload, orgId),
  });

  const create = useMutation({
    mutationFn: ({ payload, isPortal }) =>
      isPortal
        ? api.createPortalAppointment(payload, orgId)
        : api.createAppointment(payload, orgId),
    onSuccess: (created) => {
      invalidateAll(created?.id);
      toast.success(`Appointment ${created?.appointmentCode || ''} booked successfully.`);
    },
    onError: (err) => {
      toast.error(extractAppointmentErrMsg(err, 'Failed to book appointment'));
    },
  });

  const updateNotes = useMutation({
    mutationFn: ({ id, payload }) => api.updateAppointmentNotes(id, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated?.id);
      toast.success('Appointment notes updated.');
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to update notes')),
  });

  const addServiceLine = useMutation({
    mutationFn: ({ id, payload }) => api.addAppointmentServiceLine(id, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated?.id);
      toast.success('Service added and visit timing recalculated.');
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to add service')),
  });

  const removeServiceLine = useMutation({
    mutationFn: ({ id, lineItemId }) =>
      api.removeAppointmentServiceLine(id, lineItemId, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated?.id);
      toast.success('Service removed and visit timing recalculated.');
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to remove service')),
  });

  const updateLineStatus = useMutation({
    mutationFn: ({ id, lineItemId, payload }) =>
      api.updateServiceLineStatus(id, lineItemId, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated?.id);
      toast.success('Service progress updated.');
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to update service status')),
  });

  const reassignResource = useMutation({
    mutationFn: ({ id, bookingId, payload }) =>
      api.reassignAppointmentResource(id, bookingId, payload, orgId),
    onSuccess: (updated) => {
      invalidateAll(updated?.id);
      toast.success('Resource reassigned successfully.');
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to reassign resource')),
  });

  const checkIn = useMutation({
    mutationFn: ({ id, payload }) => api.checkInAppointment(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      if (res?.earlyCheckInWarning) {
        toast.warning(res.earlyCheckInWarning);
      } else {
        toast.success(`Customer checked in for ${res?.appointmentCode || 'appointment'}.`);
      }
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Check-in failed')),
  });

  const transitionStatus = useMutation({
    mutationFn: ({ id, payload, isPortalConfirm }) =>
      isPortalConfirm
        ? api.confirmPortalAppointment(id, orgId)
        : api.transitionAppointmentStatus(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      toast.success(`Appointment status updated to ${res?.status?.replace('_', ' ') || 'updated'}.`);
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Status transition failed')),
  });

  const reschedule = useMutation({
    mutationFn: ({ id, payload, isPortal }) =>
      isPortal
        ? api.reschedulePortalAppointment(id, payload, orgId)
        : api.rescheduleAppointment(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      toast.success(`Appointment ${res?.appointmentCode || ''} rescheduled.`);
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Reschedule failed')),
  });

  const cancel = useMutation({
    mutationFn: ({ id, payload, isPortal }) =>
      isPortal
        ? api.cancelPortalAppointment(id, payload, orgId)
        : api.cancelAppointment(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      toast.success(`Appointment ${res?.appointmentCode || ''} cancelled.`);
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Cancellation failed')),
  });

  const markNoShow = useMutation({
    mutationFn: ({ id, payload }) => api.markAppointmentNoShow(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      toast.success(`Appointment ${res?.appointmentCode || ''} marked as no-show.`);
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to mark no-show')),
  });

  const waiveFee = useMutation({
    mutationFn: ({ id, payload }) => api.waiveAppointmentFee(id, payload, orgId),
    onSuccess: (res) => {
      invalidateAll(res?.id);
      toast.success('Fee waived and recorded.');
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to waive fee')),
  });

  const updatePolicies = useMutation({
    mutationFn: (payload) => api.updateAppointmentPolicies(payload, orgId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
      toast.success('Appointment policies saved.');
    },
    onError: (err) => toast.error(extractAppointmentErrMsg(err, 'Failed to update policies')),
  });

  return {
    checkSlots,
    create,
    updateNotes,
    addServiceLine,
    removeServiceLine,
    updateLineStatus,
    reassignResource,
    checkIn,
    transitionStatus,
    reschedule,
    cancel,
    markNoShow,
    waiveFee,
    updatePolicies,
  };
}
