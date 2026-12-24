import {
  LayoutDashboard,
  Building2,
  ShieldCheck,
  UserCheck,
  Store,
  Users,
  User,
  CalendarCheck,
  Clock,
  Scissors,
  CalendarRange,
  Sparkles,
  Armchair,
  UserPlus,
} from 'lucide-react';

export const SIDEBAR_MODULE_CONFIG = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    allowedRoles: ['SUPER_ADMIN', 'OWNER', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FRONT_DESK', 'SERVICE_STAFF'],
    path: '/dashboard',
  },
  {
    id: 'users',
    label: 'User Management',
    icon: Users,
    allowedRoles: ['SUPER_ADMIN', 'OWNER', 'BRANCH_MANAGER'],
    requiredPermission: 'users.view',
    path: '/users',
  },
  {
    id: 'organisations',
    label: 'Organisations & Setup',
    icon: Building2,
    allowedRoles: ['SUPER_ADMIN'],
    requiredPermission: 'organizations.view',
    path: '/super-admin/organisations',
  },
  {
    id: 'super-admin-roles',
    label: 'Roles & Access Control',
    icon: ShieldCheck,
    allowedRoles: ['SUPER_ADMIN'],
    requiredPermission: 'roles.view',
    path: '/super-admin/roles',
  },
  {
    id: 'my-organisation',
    label: 'My Organization',
    icon: Building2,
    allowedRoles: ['OWNER'],
    requiredPermission: 'organizations.view',
    path: '/owner/organisation/setup',
  },
  {
    id: 'branches',
    label: 'Branch Management',
    icon: Store,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FRONT_DESK'],
    requiredPermission: 'branches.view',
    path: '/branches',
  },
  {
    id: 'staff',
    label: 'Staff Management',
    icon: UserCheck,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FRONT_DESK'],
    requiredPermission: 'staff.view',
    path: '/staff',
  },
  // Appointment Management (Module 18)
  {
    id: 'appointments',
    label: 'Appointments',
    icon: CalendarCheck,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'FRONT_DESK'],
    requiredPermission: 'appointments.view',
    path: '/appointments',
  },
  // Customer Management (Module 15)
  {
    id: 'customers',
    label: 'Customers',
    icon: Users,
    allowedRoles: [
      'SUPER_ADMIN',
      'OWNER',
      'BRANCH_MANAGER',
      'FRONT_DESK',
      'SERVICE_STAFF',
      'ACCOUNTANT',
      'MARKETING_MANAGER',
    ],
    requiredPermission: 'customers.view',
    path: '/customers',
  },
  // Customer CRM Segments (Module 16)
  {
    id: 'customer-segments',
    label: 'Customer Segments',
    icon: Users,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'MARKETING_MANAGER'],
    requiredPermission: 'customer_crm.segments_view',
    path: '/customers/segments',
  },
  // Lead Management (Module 17)
  {
    id: 'leads',
    label: 'Lead Management',
    icon: UserPlus,
    allowedRoles: [
      'SUPER_ADMIN',
      'OWNER',
      'BRANCH_MANAGER',
      'FRONT_DESK',
      'MARKETING_MANAGER',
    ],
    requiredPermission: 'leads.view',
    path: '/leads',
  },
  // Staff Scheduling Management (Module 07)
  {
    id: 'staff-scheduling',
    label: 'Staff Scheduling',
    icon: CalendarRange,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'FRONT_DESK'],
    requiredPermission: 'staff_schedule.view',
    path: '/scheduling',
  },
  // Staff Attendance Management (Module 08)
  {
    id: 'staff-attendance',
    label: 'Staff Attendance',
    icon: Clock,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FRONT_DESK'],
    requiredPermission: 'staff_attendance.view',
    path: '/attendance',
  },
  // Staff Leave Management (Module 09)
  {
    id: 'staff-leave',
    label: 'Staff Leave',
    icon: CalendarCheck,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FRONT_DESK'],
    requiredPermission: 'staff_leave.view',
    path: '/leave',
  },
  // Service Management (Module 11)
  {
    id: 'services',
    label: 'Services',
    icon: Sparkles,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'FRONT_DESK', 'SERVICE_STAFF', 'MARKETING_MANAGER'],
    requiredPermission: 'services.view',
    path: '/services',
  },
  // Service Package Management (Module 12)
  {
    id: 'service-packages',
    label: 'Service Packages',
    icon: Sparkles,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'FRONT_DESK', 'ACCOUNTANT', 'MARKETING_MANAGER'],
    requiredPermission: 'service_packages.view',
    path: '/service-packages',
  },
  // Add-on Management (Module 13)
  {
    id: 'addons',
    label: 'Add-ons',
    icon: Sparkles,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'FRONT_DESK', 'SERVICE_STAFF', 'MARKETING_MANAGER'],
    requiredPermission: 'addons.view',
    path: '/addons',
  },
  // Resource Management (Module 14)
  {
    id: 'resources',
    label: 'Resources',
    icon: Armchair,
    allowedRoles: ['SUPER_ADMIN', 'OWNER', 'BRANCH_MANAGER', 'FRONT_DESK', 'SERVICE_STAFF'],
    requiredPermission: 'resource.view',
    path: '/resources',
  },
  // Customer Portal Appointments (Module 18)
  {
    id: 'customer-portal-appointments',
    label: 'My Appointments',
    icon: CalendarCheck,
    allowedRoles: ['CUSTOMER'],
    requiredPermission: 'appointments.view',
    path: '/portal/appointments',
  },
  // Customer Portal Service Packages (Module 12)
  {
    id: 'customer-portal-packages',
    label: 'My Packages',
    icon: Sparkles,
    allowedRoles: ['CUSTOMER'],
    requiredPermission: 'service_packages.customer_view',
    path: '/portal/packages',
  },
  // Customer Portal Own Profile (Module 15)
  {
    id: 'customer-portal-profile',
    label: 'My Profile',
    icon: User,
    allowedRoles: ['CUSTOMER'],
    requiredPermission: 'customers.customer_view',
    path: '/portal/profile',
  },
  // Service Category Management (Module 10)
  {
    id: 'service-categories',
    label: 'Service Categories',
    icon: Scissors,
    allowedRoles: ['OWNER', 'BRANCH_MANAGER', 'MARKETING_MANAGER'],
    requiredPermission: 'service_categories.view',
    path: '/services/categories',
  },
  // Service Staff dedicated navigation modules
  {
    id: 'my-appointments',
    label: 'My Appointments',
    icon: CalendarCheck,
    allowedRoles: ['SERVICE_STAFF', 'STAFF'],
    requiredPermission: 'appointments.view',
    path: '/appointments/my',
  },
  {
    id: 'my-profile',
    label: 'My Profile',
    icon: UserCheck,
    allowedRoles: ['SERVICE_STAFF', 'STAFF'],
    requiredPermission: 'staff.view',
    path: '/staff/me',
  },
  {
    id: 'my-schedule',
    label: 'My Schedule',
    icon: CalendarCheck,
    allowedRoles: ['SERVICE_STAFF', 'STAFF'],
    requiredPermission: 'staff_schedule.view',
    path: '/scheduling/my-schedule',
  },
  {
    id: 'my-attendance',
    label: 'My Attendance',
    icon: Clock,
    allowedRoles: ['SERVICE_STAFF', 'STAFF'],
    requiredPermission: 'staff_attendance.view',
    path: '/attendance',
  },
  {
    id: 'my-leave',
    label: 'My Leave',
    icon: CalendarCheck,
    allowedRoles: ['SERVICE_STAFF', 'STAFF'],
    requiredPermission: 'staff_leave.view',
    path: '/leave/my-leave',
  },
];

export const getAuthorizedNavModules = (userRole = 'SUPER_ADMIN', allUserRoles = []) => {
  const normUserRole = String(userRole || '').toUpperCase().replace(/[\s-]+/g, '_');
  const roleList = [
    normUserRole,
    ...(Array.isArray(allUserRoles) ? allUserRoles : []).map((r) =>
      String(r).toUpperCase().replace(/[\s-]+/g, '_'),
    ),
  ].filter(Boolean);

  const isSuperAdmin = roleList.includes('SUPER_ADMIN') || roleList.includes('SUPERADMIN');

  // Platform Super Admin (SaaS Owner) oversees platform administration ONLY
  // Strictly isolated from salon tenant operations (branches, staff, scheduling, attendance, leave)
  if (isSuperAdmin) {
    const superAdminPlatformModules = ['dashboard', 'users', 'organisations', 'super-admin-roles', 'resources', 'customers', 'leads'];
    return SIDEBAR_MODULE_CONFIG.filter((m) => superAdminPlatformModules.includes(m.id));
  }

  const effectiveRoles = roleList.length > 0 ? roleList : ['OWNER'];

  return SIDEBAR_MODULE_CONFIG.filter((module) => {
    // Tenant users cannot see platform-level super admin modules
    if (module.id === 'organisations' || module.id === 'super-admin-roles') {
      return false;
    }
    if (!module.allowedRoles || module.allowedRoles.length === 0) return true;
    return module.allowedRoles.some((allowedRole) => {
      const normAllowed = allowedRole.toUpperCase().replace(/[\s-]+/g, '_');
      return effectiveRoles.includes(normAllowed);
    });
  });
};
