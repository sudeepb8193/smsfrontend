import { QueryClient } from '@tanstack/react-query';

/**
 * Production-Level Centralized QueryClient for the Salon Management System (SMS).
 * Implements intelligent caching, garbage collection, and strict multi-tenant isolation.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute freshness window
      gcTime: 5 * 60 * 1000, // 5 minutes cache retention
      refetchOnWindowFocus: false, // Prevent jarring refetches on window focus
      refetchOnReconnect: true, // Auto-revalidate on internet reconnection
      refetchOnMount: true, // Only revalidate if stale
      retry: 1, // Bounded retry for transient failures
    },
  },
});

/**
 * Parameter-aware, predictable hierarchical query key builders.
 * Ensures strict scoping by tenant context, branch context, and query filters.
 */
export const queryKeys = {
  staff: {
    all: ['staff'],
    lists: () => [...queryKeys.staff.all, 'list'],
    list: (orgId, branchId, params) => [
      ...queryKeys.staff.lists(),
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    details: () => [...queryKeys.staff.all, 'detail'],
    detail: (orgId, staffId) => [...queryKeys.staff.details(), orgId, staffId],
  },
  users: {
    all: ['users'],
    lists: () => [...queryKeys.users.all, 'list'],
    list: (orgId, params) => [...queryKeys.users.lists(), orgId || 'no-org', params || {}],
    details: () => [...queryKeys.users.all, 'detail'],
    detail: (orgId, userId) => [...queryKeys.users.details(), orgId, userId],
    roles: (orgId) => [...queryKeys.users.all, 'roles', orgId || 'no-org'],
  },
  branches: {
    all: ['branches'],
    lists: () => [...queryKeys.branches.all, 'list'],
    list: (orgId, params) => [
      ...queryKeys.branches.lists(),
      orgId || 'no-org',
      params || {},
    ],
    details: () => [...queryKeys.branches.all, 'detail'],
    detail: (orgId, branchId) => [...queryKeys.branches.details(), orgId, branchId],
  },
  organisations: {
    all: ['organisations'],
    lists: () => [...queryKeys.organisations.all, 'list'],
    list: (params) => [...queryKeys.organisations.lists(), params || {}],
    details: () => [...queryKeys.organisations.all, 'detail'],
    detail: (orgId) => [...queryKeys.organisations.details(), orgId],
    marketplace: () => [...queryKeys.organisations.all, 'marketplace'],
  },
  serviceCategories: {
    all: ['serviceCategories'],
    tree: (orgId, branchId, params) => [
      ...queryKeys.serviceCategories.all,
      'tree',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    detail: (orgId, categoryId) => [
      ...queryKeys.serviceCategories.all,
      'detail',
      orgId || 'no-org',
      categoryId,
    ],
    branchSettings: (orgId, categoryId, branchId) => [
      ...queryKeys.serviceCategories.all,
      'branchSettings',
      orgId || 'no-org',
      categoryId,
      branchId,
    ],
  },
  addons: {
    all: ['addons'],
    lists: () => [...queryKeys.addons.all, 'list'],
    list: (params) => [...queryKeys.addons.lists(), params || {}],
    detail: (id) => [...queryKeys.addons.all, 'detail', id],
    services: (id) => [...queryKeys.addons.all, 'services', id],
    branchAvailability: (id) => [...queryKeys.addons.all, 'branchAvailability', id],
    commission: (id) => [...queryKeys.addons.all, 'commission', id],
  },
  roles: {
    all: ['roles'],
    lists: () => [...queryKeys.roles.all, 'list'],
    list: (orgId, params) => [...queryKeys.roles.lists(), orgId || 'global', params || {}],
    permissions: (roleId) => [...queryKeys.roles.all, 'permissions', roleId],
    matrix: () => [...queryKeys.roles.all, 'matrix'],
    staffOverrides: (staffId) => [...queryKeys.roles.all, 'overrides', staffId],
  },
  staffDesignation: {
    all: ['staffDesignation'],
    tab: (tabName, staffId, orgId, params) => [
      ...queryKeys.staffDesignation.all,
      tabName,
      staffId,
      orgId || 'no-org',
      params || {},
    ],
  },
  staffScheduling: {
    all: ['staffScheduling'],
    tab: (tabName, orgId, branchId, params) => [
      ...queryKeys.staffScheduling.all,
      tabName,
      orgId || 'no-org',
      branchId || 'no-branch',
      params || {},
    ],
  },
  staffAttendance: {
    all: ['staffAttendance'],
    tab: (tabName, orgId, branchId, params) => [
      ...queryKeys.staffAttendance.all,
      tabName,
      orgId || 'no-org',
      branchId || 'no-branch',
      params || {},
    ],
  },
  staffLeave: {
    all: ['staffLeave'],
    types: (orgId, params) => [
      ...queryKeys.staffLeave.all,
      'types',
      orgId || 'no-org',
      params || {},
    ],
    balances: (orgId, branchId, params) => [
      ...queryKeys.staffLeave.all,
      'balances',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    myBalances: (orgId, params) => [
      ...queryKeys.staffLeave.all,
      'myBalances',
      orgId || 'no-org',
      params || {},
    ],
    transactions: (orgId, params) => [
      ...queryKeys.staffLeave.all,
      'transactions',
      orgId || 'no-org',
      params || {},
    ],
    requests: (orgId, branchId, params) => [
      ...queryKeys.staffLeave.all,
      'requests',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    myRequests: (orgId, params) => [
      ...queryKeys.staffLeave.all,
      'myRequests',
      orgId || 'no-org',
      params || {},
    ],
    approvals: (orgId, branchId, params) => [
      ...queryKeys.staffLeave.all,
      'approvals',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    calendar: (orgId, branchId, params) => [
      ...queryKeys.staffLeave.all,
      'calendar',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    blackout: (orgId, branchId, params) => [
      ...queryKeys.staffLeave.all,
      'blackout',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    reports: (orgId, branchId, params) => [
      ...queryKeys.staffLeave.all,
      'reports',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    tab: (tabName, orgId, branchId, params) => [
      ...queryKeys.staffLeave.all,
      tabName,
      orgId || 'no-org',
      branchId || 'no-branch',
      params || {},
    ],
  },
  resources: {
    all: ['resources'],
    overview: (orgId, branchId) => [
      ...queryKeys.resources.all,
      'overview',
      orgId || 'no-org',
      branchId || 'all-branches',
    ],
    types: (orgId, params) => [
      ...queryKeys.resources.all,
      'types',
      orgId || 'no-org',
      params || {},
    ],
    typeDetail: (orgId, id) => [
      ...queryKeys.resources.all,
      'typeDetail',
      orgId || 'no-org',
      id,
    ],
    list: (orgId, branchId, params) => [
      ...queryKeys.resources.all,
      'list',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    detail: (orgId, id) => [
      ...queryKeys.resources.all,
      'detail',
      orgId || 'no-org',
      id,
    ],
    blocks: (orgId, branchId, params) => [
      ...queryKeys.resources.all,
      'blocks',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    availability: (orgId, branchId, params) => [
      ...queryKeys.resources.all,
      'availability',
      orgId || 'no-org',
      branchId || 'no-branch',
      params || {},
    ],
    maintenance: (orgId, branchId, params) => [
      ...queryKeys.resources.all,
      'maintenance',
      orgId || 'no-org',
      branchId || 'all-branches',
      params || {},
    ],
    resourceMaintenance: (orgId, resourceId, params) => [
      ...queryKeys.resources.all,
      'resourceMaintenance',
      orgId || 'no-org',
      resourceId,
      params || {},
    ],
  },
  customers: {
    all: ['customers'],
    list: (orgId, params) => [
      ...queryKeys.customers.all,
      'list',
      orgId || 'no-org',
      params || {},
    ],
    detail: (orgId, id) => [
      ...queryKeys.customers.all,
      'detail',
      orgId || 'no-org',
      id,
    ],
    duplicateCheck: (orgId, params) => [
      ...queryKeys.customers.all,
      'duplicateCheck',
      orgId || 'no-org',
      params || {},
    ],
    addresses: (orgId, customerId) => [
      ...queryKeys.customers.all,
      'addresses',
      orgId || 'no-org',
      customerId,
    ],
    preferences: (orgId, customerId) => [
      ...queryKeys.customers.all,
      'preferences',
      orgId || 'no-org',
      customerId,
    ],
    notes: (orgId, customerId) => [
      ...queryKeys.customers.all,
      'notes',
      orgId || 'no-org',
      customerId,
    ],
    tagSuggestions: (orgId, q) => [
      ...queryKeys.customers.all,
      'tagSuggestions',
      orgId || 'no-org',
      q || '',
    ],
    mergePreview: (orgId, survivingId, mergedId) => [
      ...queryKeys.customers.all,
      'mergePreview',
      orgId || 'no-org',
      survivingId,
      mergedId,
    ],
    portalProfile: (orgId) => [
      ...queryKeys.customers.all,
      'portalProfile',
      orgId || 'no-org',
    ],
    timeline: (orgId, customerId, params) => [
      ...queryKeys.customers.all,
      'crmTimeline',
      orgId || 'no-org',
      customerId,
      params || {},
    ],
    timelineDetail: (orgId, customerId, eventId) => [
      ...queryKeys.customers.all,
      'crmTimelineDetail',
      orgId || 'no-org',
      customerId,
      eventId,
    ],
    favorites: (orgId, customerId) => [
      ...queryKeys.customers.all,
      'crmFavorites',
      orgId || 'no-org',
      customerId,
    ],
    metrics: (orgId, customerId) => [
      ...queryKeys.customers.all,
      'crmMetrics',
      orgId || 'no-org',
      customerId,
    ],
    segments: (orgId, params) => [
      ...queryKeys.customers.all,
      'crmSegments',
      orgId || 'no-org',
      params || {},
    ],
    segmentDetail: (orgId, segmentId) => [
      ...queryKeys.customers.all,
      'crmSegmentDetail',
      orgId || 'no-org',
      segmentId,
    ],
    segmentMembers: (orgId, segmentId, params) => [
      ...queryKeys.customers.all,
      'crmSegmentMembers',
      orgId || 'no-org',
      segmentId,
      params || {},
    ],
    quarantineRefunds: (orgId, params) => [
      ...queryKeys.customers.all,
      'crmQuarantineRefunds',
      orgId || 'no-org',
      params || {},
    ],
    portalTimeline: (orgId, params) => [
      ...queryKeys.customers.all,
      'crmPortalTimeline',
      orgId || 'no-org',
      params || {},
    ],
    portalFavorites: (orgId) => [
      ...queryKeys.customers.all,
      'crmPortalFavorites',
      orgId || 'no-org',
    ],
    portalSummary: (orgId) => [
      ...queryKeys.customers.all,
      'crmPortalSummary',
      orgId || 'no-org',
    ],
  },
  leads: {
    all: ['leads'],
    dashboard: (orgId, branchId) => [
      ...queryKeys.leads.all,
      'dashboard',
      orgId || 'no-org',
      branchId || 'all-branches',
    ],
    list: (orgId, params) => [
      ...queryKeys.leads.all,
      'list',
      orgId || 'no-org',
      params || {},
    ],
    kanban: (orgId, params) => [
      ...queryKeys.leads.all,
      'kanban',
      orgId || 'no-org',
      params || {},
    ],
    myLeads: (orgId, params) => [
      ...queryKeys.leads.all,
      'myLeads',
      orgId || 'no-org',
      params || {},
    ],
    dueFollowUps: (orgId, params) => [
      ...queryKeys.leads.all,
      'dueFollowUps',
      orgId || 'no-org',
      params || {},
    ],
    detail: (orgId, id) => [
      ...queryKeys.leads.all,
      'detail',
      orgId || 'no-org',
      id,
    ],
    assignments: (orgId, id) => [
      ...queryKeys.leads.all,
      'assignments',
      orgId || 'no-org',
      id,
    ],
    followUps: (orgId, id) => [
      ...queryKeys.leads.all,
      'followUps',
      orgId || 'no-org',
      id,
    ],
    conversionPreview: (orgId, id) => [
      ...queryKeys.leads.all,
      'conversionPreview',
      orgId || 'no-org',
      id,
    ],
    customerMatch: (orgId, params) => [
      ...queryKeys.leads.all,
      'customerMatch',
      orgId || 'no-org',
      params || {},
    ],
    settings: (orgId) => [
      ...queryKeys.leads.all,
      'settings',
      orgId || 'no-org',
    ],
    lookups: (orgId, branchId) => [
      ...queryKeys.leads.all,
      'lookups',
      orgId || 'no-org',
      branchId || 'all-branches',
    ],
  },
  appointments: {
    all: ['appointments'],
    summary: (orgId, branchId) => [
      ...queryKeys.appointments.all,
      'summary',
      orgId || 'no-org',
      branchId || 'all-branches',
    ],
    lists: () => [...queryKeys.appointments.all, 'list'],
    list: (orgId, params) => [
      ...queryKeys.appointments.lists(),
      orgId || 'no-org',
      params || {},
    ],
    my: (orgId, params) => [
      ...queryKeys.appointments.all,
      'my',
      orgId || 'no-org',
      params || {},
    ],
    detail: (orgId, id) => [
      ...queryKeys.appointments.all,
      'detail',
      orgId || 'no-org',
      id,
    ],
    policies: (orgId, branchId) => [
      ...queryKeys.appointments.all,
      'policies',
      orgId || 'no-org',
      branchId || 'org-default',
    ],
    contextCustomers: (orgId, search) => [
      ...queryKeys.appointments.all,
      'contextCustomers',
      orgId || 'no-org',
      search || '',
    ],
    contextServices: (orgId, params) => [
      ...queryKeys.appointments.all,
      'contextServices',
      orgId || 'no-org',
      params || {},
    ],
    contextStaff: (orgId, params) => [
      ...queryKeys.appointments.all,
      'contextStaff',
      orgId || 'no-org',
      params || {},
    ],
    contextAddons: (orgId, params) => [
      ...queryKeys.appointments.all,
      'contextAddons',
      orgId || 'no-org',
      params || {},
    ],
    contextResources: (orgId, params) => [
      ...queryKeys.appointments.all,
      'contextResources',
      orgId || 'no-org',
      params || {},
    ],
    portalList: (orgId, params) => [
      ...queryKeys.appointments.all,
      'portalList',
      orgId || 'no-org',
      params || {},
    ],
    portalDetail: (orgId, id) => [
      ...queryKeys.appointments.all,
      'portalDetail',
      orgId || 'no-org',
      id,
    ],
    portalBranches: (orgId) => [
      ...queryKeys.appointments.all,
      'portalBranches',
      orgId || 'no-org',
    ],
  },
};

/**
 * Invalidate a specific feature's query cache upon mutations.
 */
export function invalidateModuleCache(moduleKey) {
  if (queryKeys[moduleKey]) {
    queryClient.invalidateQueries({ queryKey: queryKeys[moduleKey].all });
  }
}

/**
 * Strict Security Guard: Purge all cached server state on logout or organization switch
 * to completely eliminate cross-tenant data leakage risks.
 */
export function clearTenantCache() {
  queryClient.clear();
}

export default queryClient;

