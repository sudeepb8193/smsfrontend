import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../config/queryClient';
import { useAuth } from '../../auth/hooks/useAuth';
import { toast } from '../../../components/shared/Toast';
import * as api from '../api/leadsApi';
import { extractLeadErrMsg } from '../utils/leadConstants';

export function useLeadDashboard(branchId, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.dashboard(orgId, branchId),
    queryFn: () => api.getLeadDashboard({ branchId }, orgId),
    enabled: Boolean(orgId),
  });
}

export function useLeadsList(params = {}, orgIdOverride, options = {}) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.list(orgId, params),
    queryFn: () => api.listLeads(params, orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
  });
}

export function useLeadsKanban(params = {}, orgIdOverride, options = {}) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.kanban(orgId, params),
    queryFn: () => api.getLeadsKanban(params, orgId),
    enabled: Boolean(orgId) && (options.enabled ?? true),
  });
}

export function useMyLeads(params = {}, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.myLeads(orgId, params),
    queryFn: () => api.listMyLeads(params, orgId),
    enabled: Boolean(orgId),
  });
}

export function useDueFollowUps(params = {}, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.dueFollowUps(orgId, params),
    queryFn: () => api.getDueFollowUps(params, orgId),
    enabled: Boolean(orgId),
  });
}

export function useLeadDetail(id, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.detail(orgId, id),
    queryFn: () => api.getLeadDetail(id, orgId),
    enabled: Boolean(orgId && id),
  });
}

export function useLeadConversionPreview(id, enabled = false, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.conversionPreview(orgId, id),
    queryFn: () => api.getLeadConversionPreview(id, orgId),
    enabled: Boolean(orgId && id && enabled),
  });
}

export function useLeadCustomerMatch(params = {}, enabled = true, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const hasContact = Boolean(params?.email?.trim() || params?.phoneNumber?.trim());
  return useQuery({
    queryKey: queryKeys.leads.customerMatch(orgId, params),
    queryFn: () => api.matchLeadCustomers(params, orgId),
    enabled: Boolean(orgId && hasContact && enabled),
  });
}

export function useLeadSettings(orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  return useQuery({
    queryKey: queryKeys.leads.settings(orgId),
    queryFn: () => api.getLeadSettings(orgId),
    enabled: Boolean(orgId),
  });
}

export function useLeadLookups(branchId, orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;

  const branchesQuery = useQuery({
    queryKey: [...queryKeys.leads.lookups(orgId, branchId), 'branches'],
    queryFn: () => api.lookupLeadBranches(orgId),
    enabled: Boolean(orgId),
    staleTime: 5 * 60 * 1000,
  });

  const servicesQuery = useQuery({
    queryKey: [...queryKeys.leads.lookups(orgId, branchId), 'services'],
    queryFn: () => api.lookupLeadServices(orgId),
    enabled: Boolean(orgId),
    staleTime: 5 * 60 * 1000,
  });

  const staffQuery = useQuery({
    queryKey: [...queryKeys.leads.lookups(orgId, branchId), 'staff'],
    queryFn: () => api.lookupLeadStaff(branchId, orgId),
    enabled: Boolean(orgId),
    staleTime: 60 * 1000,
  });

  return {
    branches: branchesQuery.data || [],
    services: servicesQuery.data || [],
    staff: staffQuery.data || [],
    isLoading:
      branchesQuery.isLoading || servicesQuery.isLoading || staffQuery.isLoading,
  };
}

export function useLeadMutations(orgIdOverride) {
  const { user } = useAuth();
  const orgId = orgIdOverride || user?.organizationId;
  const qc = useQueryClient();

  const invalidateLeads = (leadId) => {
    qc.invalidateQueries({ queryKey: queryKeys.leads.all });
    if (leadId && orgId) {
      qc.invalidateQueries({ queryKey: queryKeys.leads.detail(orgId, leadId) });
    }
  };

  const createLead = useMutation({
    mutationFn: (payload) => api.createLead(payload, orgId),
    onSuccess: (res) => {
      invalidateLeads(res?.lead?.id);
      toast.success(`Lead "${res?.lead?.fullName || ''}" captured.`);
    },
    onError: (err) => {
      toast.error(extractLeadErrMsg(err, 'Failed to capture lead'));
    },
  });

  const updateLead = useMutation({
    mutationFn: ({ id, payload }) => api.updateLead(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      toast.success('Lead details updated.');
    },
    onError: (err) => {
      toast.error(extractLeadErrMsg(err, 'Failed to update lead'));
    },
  });

  const deleteLead = useMutation({
    mutationFn: (id) => api.deleteLead(id, orgId),
    onSuccess: () => {
      invalidateLeads();
      toast.success('Lead archived.');
    },
    onError: (err) => {
      toast.error(extractLeadErrMsg(err, 'Failed to archive lead'));
    },
  });

  const assignLead = useMutation({
    mutationFn: ({ id, payload }) => api.assignLead(id, payload, orgId),
    onSuccess: (res, vars) => {
      invalidateLeads(vars.id);
      toast.success(
        res?.staffName
          ? `Lead assigned to ${res.staffName}.`
          : 'Lead assignment updated.',
      );
    },
    onError: (err) => {
      if (err?.code !== 'CROSS_BRANCH_ASSIGNMENT_CONFIRMATION_REQUIRED') {
        toast.error(extractLeadErrMsg(err, 'Failed to assign lead'));
      }
    },
  });

  const bulkAssign = useMutation({
    mutationFn: (payload) => api.bulkAssignLeads(payload, orgId),
    onSuccess: (res) => {
      invalidateLeads();
      toast.success(
        `${res?.reassignedCount || 0} lead(s) assigned to ${res?.staffName || 'staff'}.`,
      );
    },
    onError: (err) => {
      if (err?.code !== 'CROSS_BRANCH_ASSIGNMENT_CONFIRMATION_REQUIRED') {
        toast.error(extractLeadErrMsg(err, 'Failed to bulk reassign leads'));
      }
    },
  });

  const logFollowUp = useMutation({
    mutationFn: ({ id, payload }) => api.logLeadFollowUp(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      toast.success('Follow-up activity logged.');
    },
    onError: (err) => {
      toast.error(extractLeadErrMsg(err, 'Failed to log follow-up'));
    },
  });

  const transitionStatus = useMutation({
    mutationFn: ({ id, toStatus }) =>
      api.transitionLeadStatus(id, { toStatus }, orgId),
    onMutate: async ({ id, toStatus }) => {
      // Optimistically move card across Kanban columns with full rollback on error
      await qc.cancelQueries({ queryKey: [...queryKeys.leads.all, 'kanban'] });
      const previousKanbans = qc.getQueriesData({
        queryKey: [...queryKeys.leads.all, 'kanban'],
      });

      previousKanbans.forEach(([key, oldData]) => {
        if (!oldData?.columns) return;
        const nextColumns = {};
        let movedCard = null;
        for (const [colKey, colVal] of Object.entries(oldData.columns)) {
          const filtered = (colVal.items || []).filter((item) => {
            if (item.id === id) {
              movedCard = { ...item, status: toStatus };
              return false;
            }
            return true;
          });
          nextColumns[colKey] = {
            ...colVal,
            items: filtered,
            totalCount:
              filtered.length < (colVal.items || []).length
                ? Math.max(0, colVal.totalCount - 1)
                : colVal.totalCount,
          };
        }
        if (movedCard && nextColumns[toStatus]) {
          nextColumns[toStatus] = {
            ...nextColumns[toStatus],
            items: [movedCard, ...(nextColumns[toStatus].items || [])],
            totalCount: nextColumns[toStatus].totalCount + 1,
          };
          qc.setQueryData(key, { ...oldData, columns: nextColumns });
        }
      });

      return { previousKanbans };
    },
    onError: (err, _vars, context) => {
      if (context?.previousKanbans) {
        context.previousKanbans.forEach(([key, data]) => {
          qc.setQueryData(key, data);
        });
      }
      toast.error(extractLeadErrMsg(err, 'Unable to update lead status'));
    },
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      toast.success(`Lead moved to ${vars.toStatus}.`);
    },
  });

  const convertLead = useMutation({
    mutationFn: ({ id, payload }) => api.convertLeadToCustomer(id, payload, orgId),
    onSuccess: (res, vars) => {
      invalidateLeads(vars.id);
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      toast.success(
        res?.linkedExisting
          ? `Lead linked to existing customer ${res?.customer?.fullName || ''}.`
          : `Lead converted to customer ${res?.customer?.fullName || ''} (${res?.customer?.customerCode || ''}).`,
      );
    },
    onError: (err) => {
      if (err?.code !== 'EXISTING_CUSTOMER_MATCH') {
        toast.error(extractLeadErrMsg(err, 'Failed to convert lead'));
      }
    },
  });

  const markLost = useMutation({
    mutationFn: ({ id, payload }) => api.markLeadLost(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      toast.success('Lead marked as Lost.');
    },
    onError: (err) => {
      toast.error(extractLeadErrMsg(err, 'Failed to mark lead as Lost'));
    },
  });

  const reopenLead = useMutation({
    mutationFn: ({ id, payload }) => api.reopenLead(id, payload, orgId),
    onSuccess: (_, vars) => {
      invalidateLeads(vars.id);
      toast.success('Lead reopened to Contacted.');
    },
    onError: (err) => {
      toast.error(extractLeadErrMsg(err, 'Failed to reopen lead'));
    },
  });

  const updateSettings = useMutation({
    mutationFn: (payload) => api.updateLeadSettings(payload, orgId),
    onSuccess: () => {
      invalidateLeads();
      toast.success('Lead management settings saved.');
    },
    onError: (err) => {
      toast.error(extractLeadErrMsg(err, 'Failed to save settings'));
    },
  });

  return {
    createLead,
    updateLead,
    deleteLead,
    assignLead,
    bulkAssign,
    logFollowUp,
    transitionStatus,
    convertLead,
    markLost,
    reopenLead,
    updateSettings,
  };
}
