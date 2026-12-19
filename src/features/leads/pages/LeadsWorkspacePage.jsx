import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  Kanban,
  LayoutDashboard,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Button from '../../../components/shared/Button';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { useAuth } from '../../auth/hooks/useAuth';
import { useBranch } from '../../branch/context/BranchContext';
import { usePermission } from '../../../hooks/usePermission';
import LeadDashboardTab from './LeadDashboardTab';
import AllLeadsTab from './AllLeadsTab';
import MyLeadsTab from './MyLeadsTab';
import DueFollowUpsTab from './DueFollowUpsTab';
import QuickCaptureLeadModal from '../components/QuickCaptureLeadModal';
import AssignLeadModal from '../components/AssignLeadModal';
import BulkAssignModal from '../components/BulkAssignModal';
import LogFollowUpModal from '../components/LogFollowUpModal';
import ConvertLeadModal from '../components/ConvertLeadModal';
import MarkLostModal from '../components/MarkLostModal';
import ReopenLeadModal from '../components/ReopenLeadModal';

export default function LeadsWorkspacePage({ initialTab }) {
  const { user } = useAuth();
  const { currentBranch } = useBranch();
  const { can } = usePermission();
  const location = useLocation();
  const navigate = useNavigate();

  const orgId = user?.organizationId;
  const activeBranchId = currentBranch?.id || '';

  const resolvedTab = useMemo(() => {
    if (initialTab) return initialTab;
    if (location.pathname.endsWith('/all')) return 'all';
    if (location.pathname.endsWith('/my')) return 'my';
    if (location.pathname.endsWith('/follow-ups')) return 'follow-ups';
    return 'dashboard';
  }, [initialTab, location.pathname]);

  const [activeTab, setActiveTab] = useState(resolvedTab);
  const [filterNeedsReassignment, setFilterNeedsReassignment] = useState(false);

  // Modal states
  const [captureOpen, setCaptureOpen] = useState(false);
  const [assignLeadTarget, setAssignLeadTarget] = useState(null);
  const [bulkAssignTargets, setBulkAssignTargets] = useState(null);
  const [followUpTarget, setFollowUpTarget] = useState(null);
  const [convertTarget, setConvertTarget] = useState(null);
  const [lostTarget, setLostTarget] = useState(null);
  const [reopenTarget, setReopenTarget] = useState(null);

  const permissions = useMemo(
    () => ({
      canCreate: can('leads.create'),
      canUpdate: can('leads.update'),
      canDelete: can('leads.delete'),
      canAssign: can('leads.assign'),
      canBulkAssign: can('leads.bulk_assign'),
      canFollowUp: can('leads.followup'),
      canConvert: can('leads.convert'),
      canMarkLost: can('leads.mark_lost') || can('leads.update'),
      canReopen: can('leads.reopen') || can('leads.update'),
      canManage: can('leads.manage'),
    }),
    [can],
  );

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'all', label: 'All Leads', icon: Kanban },
    { id: 'my', label: 'My Leads', icon: UserCheck },
    { id: 'follow-ups', label: 'Due Follow-ups', icon: CalendarClock },
  ];

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId !== 'all') setFilterNeedsReassignment(false);
    const routeMap = {
      dashboard: '/leads',
      all: '/leads/all',
      my: '/leads/my',
      'follow-ups': '/leads/follow-ups',
    };
    if (routeMap[tabId] && location.pathname !== routeMap[tabId]) {
      navigate(routeMap[tabId], { replace: true });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead Management"
        description="Capture pre-customer inquiries, coordinate staff follow-ups, and convert qualified leads into customers."
        action={
          permissions.canCreate && (
            <Button
              variant="primary"
              icon={UserPlus}
              onClick={() => setCaptureOpen(true)}
            >
              Capture Lead
            </Button>
          )
        }
      />

      <UnderlineTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={handleTabChange}
        showBorder
      />

      {activeTab === 'dashboard' && (
        <LeadDashboardTab
          branchId={activeBranchId}
          orgId={orgId}
          permissions={permissions}
          onQuickCapture={() => setCaptureOpen(true)}
          onNavigateTab={handleTabChange}
          onFilterNeedsReassignment={() => {
            setFilterNeedsReassignment(true);
            handleTabChange('all');
          }}
        />
      )}

      {activeTab === 'all' && (
        <AllLeadsTab
          activeBranchId={activeBranchId}
          initialNeedsReassignment={filterNeedsReassignment}
          orgId={orgId}
          permissions={permissions}
          onQuickCapture={() => setCaptureOpen(true)}
          onAssign={(lead) => setAssignLeadTarget(lead)}
          onBulkAssign={(leads) => setBulkAssignTargets(leads)}
          onLogFollowUp={(lead) => setFollowUpTarget(lead)}
          onConvert={(lead) => setConvertTarget(lead)}
          onMarkLost={(lead) => setLostTarget(lead)}
          onReopen={(lead) => setReopenTarget(lead)}
        />
      )}

      {activeTab === 'my' && (
        <MyLeadsTab
          branchId={activeBranchId}
          orgId={orgId}
          permissions={permissions}
          onLogFollowUp={(lead) => setFollowUpTarget(lead)}
          onConvert={(lead) => setConvertTarget(lead)}
          onMarkLost={(lead) => setLostTarget(lead)}
        />
      )}

      {activeTab === 'follow-ups' && (
        <DueFollowUpsTab
          branchId={activeBranchId}
          orgId={orgId}
          permissions={permissions}
          onLogFollowUp={(lead) => setFollowUpTarget(lead)}
        />
      )}

      {/* Shared Modals */}
      <QuickCaptureLeadModal
        isOpen={captureOpen}
        onClose={() => setCaptureOpen(false)}
        defaultBranchId={activeBranchId}
        orgId={orgId}
      />

      <AssignLeadModal
        isOpen={Boolean(assignLeadTarget)}
        onClose={() => setAssignLeadTarget(null)}
        lead={assignLeadTarget}
        orgId={orgId}
      />

      <BulkAssignModal
        isOpen={Boolean(bulkAssignTargets?.length)}
        onClose={() => setBulkAssignTargets(null)}
        selectedLeads={bulkAssignTargets || []}
        orgId={orgId}
      />

      <LogFollowUpModal
        isOpen={Boolean(followUpTarget)}
        onClose={() => setFollowUpTarget(null)}
        lead={followUpTarget}
        orgId={orgId}
        onConversionRequested={(lead) => {
          if (permissions.canConvert) {
            setConvertTarget(lead);
          }
        }}
      />

      <ConvertLeadModal
        isOpen={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        lead={convertTarget}
        orgId={orgId}
      />

      <MarkLostModal
        isOpen={Boolean(lostTarget)}
        onClose={() => setLostTarget(null)}
        lead={lostTarget}
        orgId={orgId}
      />

      <ReopenLeadModal
        isOpen={Boolean(reopenTarget)}
        onClose={() => setReopenTarget(null)}
        lead={reopenTarget}
        orgId={orgId}
      />
    </div>
  );
}
