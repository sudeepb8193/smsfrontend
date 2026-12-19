import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BadgeCheck,
  Edit,
  ExternalLink,
  GitMerge,
  Lock,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Plus,
  Save,
  ShieldAlert,
  Star,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import Skeleton from '../../../components/shared/Skeleton';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import EmptyState from '../../../components/shared/EmptyState';
import { Input } from '../../../components/shared/Input';
import CustomSelector from '../../../components/shared/CustomSelector';
import DatePicker from '../../../components/shared/DatePicker';
import MediaUpload from '../../../components/shared/MediaUpload';
import Toggle from '../../../components/shared/Toggle';
import { Textarea } from '../../../components/shared/Textarea';
import { Modal } from '../../../components/shared/Modal';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { useAuth } from '../../auth/hooks/useAuth';
import { useBranch } from '../../branch/context/BranchContext';
import { usePermission } from '../../../hooks/usePermission';
import { CustomerPackagesSection } from '../../service-packages/components/CustomerPackagesSection';
import { CustomerLtvStrip } from '../components/CustomerLtvStrip';
import { CustomerTimelineTab } from '../components/CustomerTimelineTab';
import { CustomerFavoritesTab } from '../components/CustomerFavoritesTab';
import { lookupStaff } from '../api/customersApi';
import {
  useCustomerDetail,
  useCustomerMutations,
  useCustomerTagSuggestions,
} from '../hooks/useCustomers';
import AddressAutocompleteInput from '../components/AddressAutocompleteInput';

const STATUS_BADGE = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'neutral' },
  blocked: { label: 'Blocked', variant: 'danger' },
  do_not_contact: { label: 'Do Not Contact', variant: 'warning' },
};

const TAG_PALETTE = ['#8A4A52', '#0D9488', '#D97706', '#2563EB', '#7C3AED'];

function extractErrMessage(err, fallback) {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.data?.error?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
}

function CustomerPreferencesForm({
  customer,
  prefs,
  perms,
  isMarketingOnly,
  branches,
  staffList,
  onBranchChange,
  mutations,
}) {
  const [prefForm, setPrefForm] = useState({
    preferredBranchId: prefs.preferredBranchId || '',
    preferredStaffId: prefs.preferredStaffId || '',
    preferredCommunicationChannel: prefs.preferredCommunicationChannel || 'sms',
    languagePreference: prefs.languagePreference || 'en',
    marketingOptIn: Boolean(prefs.marketingOptIn),
    allergyNotes: prefs.allergyNotes || '',
    patchTestOnFile: Boolean(prefs.patchTestOnFile),
  });
  const [prefErrors, setPrefErrors] = useState({});
  const [prefServerError, setPrefServerError] = useState('');

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setPrefServerError('');
    const nextErrors = {};
    if (!isMarketingOnly && !prefForm.languagePreference.trim()) {
      nextErrors.languagePreference = 'Language code is required';
    }
    if (Object.keys(nextErrors).length > 0) {
      setPrefErrors(nextErrors);
      return;
    }

    try {
      if (isMarketingOnly) {
        await mutations.savePreferences.mutateAsync({
          customerId: customer.id,
          payload: { marketingOptIn: false },
        });
        return;
      }
      await mutations.savePreferences.mutateAsync({
        customerId: customer.id,
        payload: {
          preferredBranchId: prefForm.preferredBranchId || null,
          preferredStaffId: prefForm.preferredStaffId || null,
          preferredCommunicationChannel: prefForm.preferredCommunicationChannel,
          languagePreference: prefForm.languagePreference.trim() || 'en',
          marketingOptIn: Boolean(prefForm.marketingOptIn),
          allergyNotes: prefForm.allergyNotes?.trim() || null,
          patchTestOnFile: Boolean(prefForm.patchTestOnFile),
        },
      });
    } catch (err) {
      setPrefServerError(extractErrMessage(err, 'Failed to save preferences'));
    }
  };

  return (
    <form onSubmit={handleSavePreferences} noValidate className="space-y-5">
      {prefServerError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
        >
          {prefServerError}
        </div>
      )}

      {!isMarketingOnly && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <CustomSelector
              label="Preferred Branch"
              disabled={!perms.canEditProfile}
              value={prefForm.preferredBranchId}
              placeholder="No Branch Preference"
              onChange={(val) => {
                const nextBranch = val || '';
                setPrefForm((p) => ({
                  ...p,
                  preferredBranchId: nextBranch,
                  preferredStaffId: '',
                }));
                onBranchChange?.(nextBranch);
              }}
              options={[
                { value: '', label: 'No Branch Preference' },
                ...(Array.isArray(branches)
                  ? branches.map((b) => ({ value: b.id, label: b.name }))
                  : []),
              ]}
            />
            <CustomSelector
              label="Preferred Stylist"
              disabled={!perms.canEditProfile}
              value={prefForm.preferredStaffId}
              placeholder="No Stylist Preference"
              onChange={(val) =>
                setPrefForm((p) => ({
                  ...p,
                  preferredStaffId: val || '',
                }))
              }
              options={[
                { value: '', label: 'No Stylist Preference' },
                ...(Array.isArray(staffList)
                  ? staffList.map((s) => ({
                      value: s.id,
                      label: s.fullName,
                    }))
                  : []),
              ]}
            />
            <CustomSelector
              label="Preferred Channel"
              disabled={!perms.canEditProfile}
              isSearchable={false}
              isClearable={false}
              value={prefForm.preferredCommunicationChannel}
              onChange={(val) =>
                setPrefForm((p) => ({
                  ...p,
                  preferredCommunicationChannel: val || 'sms',
                }))
              }
              options={[
                { value: 'sms', label: 'SMS' },
                { value: 'email', label: 'Email' },
                { value: 'whatsapp', label: 'WhatsApp' },
                { value: 'push', label: 'Push' },
                { value: 'none', label: 'None' },
              ]}
            />
            <Input
              label="Language"
              maxLength={10}
              showCharCount
              disabled={!perms.canEditProfile}
              value={prefForm.languagePreference}
              error={prefErrors.languagePreference}
              onChange={(e) => {
                setPrefForm((p) => ({
                  ...p,
                  languagePreference: e.target.value,
                }));
                setPrefErrors((p) => ({ ...p, languagePreference: undefined }));
              }}
            />
          </div>

          {perms.canViewAllergyNotes ? (
            <div className="space-y-3">
              <Textarea
                label="Allergies & Contraindications"
                rows={3}
                maxLength={2000}
                showCharCount
                disabled={!perms.canEditProfile}
                placeholder="Document dye allergies, skin sensitivities, or safety notes..."
                value={prefForm.allergyNotes}
                onChange={(e) =>
                  setPrefForm((p) => ({
                    ...p,
                    allergyNotes: e.target.value,
                  }))
                }
              />
              <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
                <Toggle
                  size="sm"
                  disabled={!perms.canEditProfile}
                  checked={prefForm.patchTestOnFile}
                  onChange={(checked) =>
                    setPrefForm((p) => ({
                      ...p,
                      patchTestOnFile: checked,
                    }))
                  }
                  label="Patch test verified and on file"
                  description="Indicates patch test screening is recorded before chemical treatments."
                />
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[var(--bg-subtle)] text-xs text-[var(--text-muted)] flex items-center gap-2">
              <Lock size={14} />
              <span>Clinical allergy notes are hidden for your role.</span>
            </div>
          )}
        </>
      )}

      <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40 space-y-2">
        <Toggle
          size="sm"
          disabled={!perms.canEditProfile}
          checked={prefForm.marketingOptIn}
          onChange={(checked) =>
            setPrefForm((p) => ({
              ...p,
              marketingOptIn: checked,
            }))
          }
          label="Marketing & Promotional Communications Opt-In"
        />
        <div className="text-xs text-[var(--text-muted)]">
          Current state:{' '}
          <strong>{prefs.marketingOptIn ? 'Opted In' : 'Not Opted In'}</strong>
          {prefs.marketingOptInSource &&
            ` • Source: ${prefs.marketingOptInSource}`}
          {prefs.marketingOptedInAt &&
            ` • Opted in: ${new Date(prefs.marketingOptedInAt).toLocaleString()}`}
          {prefs.marketingOptedOutAt &&
            ` • Opted out: ${new Date(prefs.marketingOptedOutAt).toLocaleString()}`}
        </div>

        {isMarketingOnly && prefs.marketingOptIn && (
          <div className="pt-2">
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={mutations.savePreferences.isPending}
            >
              Opt Customer Out of Marketing
            </Button>
          </div>
        )}
      </div>

      {perms.canEditProfile && (
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            icon={Save}
            loading={mutations.savePreferences.isPending}
          >
            Save Preferences
          </Button>
        </div>
      )}
    </form>
  );
}

export default function CustomerDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { branches } = useBranch();
  const { can } = usePermission();
  const orgId = user?.organizationId;
  const normRole = String(role || user?.roleSlug || '')
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  const todayIso = new Date().toISOString().slice(0, 10);

  const canViewTimeline = can('customer_crm.timeline_view');
  const canViewFavorites = can('customer_crm.favorites_view');
  const canManageFavorites = can('customer_crm.favorites_manage');
  const canViewMetrics =
    can('customer_crm.metrics_view') &&
    normRole !== 'SERVICE_STAFF' &&
    normRole !== 'INVENTORY_MANAGER';
  const canReconcileMetrics = can('customer_crm.metrics_reconcile');

  const [activeTab, setActiveTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [editServerError, setEditServerError] = useState('');

  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [addrForm, setAddrForm] = useState({
    addressType: 'home',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    countryCode: 'US',
    isPrimary: false,
  });
  const [addrErrors, setAddrErrors] = useState({});
  const [addrServerError, setAddrServerError] = useState('');

  const [selectedPrefBranchId, setSelectedPrefBranchId] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [noteVisibility, setNoteVisibility] = useState('all_staff');

  const [newTagName, setNewTagName] = useState('');
  const [tagError, setTagError] = useState('');
  const [newTagColor, setNewTagColor] = useState('#8A4A52');

  const [phoneOtpModal, setPhoneOtpModal] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  const [emailTokenModal, setEmailTokenModal] = useState(false);
  const [emailTokenInput, setEmailTokenInput] = useState('');
  const [emailTokenError, setEmailTokenError] = useState('');

  const detailQuery = useCustomerDetail(id, orgId);
  const tagSuggestionsQuery = useCustomerTagSuggestions(newTagName, orgId);
  const effectivePrefBranch =
    selectedPrefBranchId ||
    detailQuery.data?.customerPreferences?.preferredBranchId ||
    undefined;
  const staffQuery = useQuery({
    queryKey: ['staff', 'lookup', orgId, effectivePrefBranch],
    queryFn: () => lookupStaff(effectivePrefBranch, orgId),
    enabled: Boolean(orgId),
  });

  const mutations = useCustomerMutations(orgId);
  const customer = detailQuery.data;
  const perms = customer?.permissions || {};
  const canManageTags = can('customers.tags_manage') || perms.canEditProfile;
  const staffList =
    staffQuery.data?.items || staffQuery.data?.data || staffQuery.data || [];

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !customer) {
    return (
      <ErrorMessage
        title="Customer Profile Unavailable"
        message={
          detailQuery.error?.message || 'We could not load this customer profile.'
        }
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const st = STATUS_BADGE[customer.status] || {
    label: customer.status,
    variant: 'neutral',
  };
  const prefs = customer.customerPreferences || {};
  const addresses = customer.customerAddresses || [];
  const tags = customer.customerTags || [];
  const notes = customer.customerNotes || [];
  const isMarketingOnly = !perms.canEditProfile && canManageTags;

  const openEditModal = () => {
    setEditForm({
      fullName: customer.fullName || '',
      email: customer.email || '',
      phoneCountryCode: customer.phoneCountryCode || '+1',
      phoneNumber: customer.phoneNumber || '',
      dateOfBirth: customer.dateOfBirth
        ? String(customer.dateOfBirth).slice(0, 10)
        : '',
      gender: customer.gender || '',
      profilePhotoUrl: customer.profilePhotoUrl || '',
      registeredBranchId: customer.registeredBranchId || '',
    });
    setEditErrors({});
    setEditServerError('');
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditServerError('');
    const nextErrors = {};
    const cleanName = (editForm.fullName || '').trim();
    const cleanEmail = (editForm.email || '').trim();
    const cleanPhone = (editForm.phoneNumber || '').trim();

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters';
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (cleanPhone && !/^[+\d\s\-()]{6,20}$/.test(cleanPhone)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number';
    }
    if (Object.keys(nextErrors).length > 0) {
      setEditErrors(nextErrors);
      return;
    }

    try {
      await mutations.update.mutateAsync({
        id: customer.id,
        payload: {
          fullName: cleanName,
          email: cleanEmail || null,
          phoneCountryCode: (editForm.phoneCountryCode || '+1').trim(),
          phoneNumber: cleanPhone || null,
          dateOfBirth: editForm.dateOfBirth || null,
          gender: editForm.gender || null,
          profilePhotoUrl: editForm.profilePhotoUrl?.trim() || null,
          registeredBranchId: editForm.registeredBranchId || null,
        },
      });
      setEditOpen(false);
    } catch (err) {
      setEditServerError(extractErrMessage(err, 'Failed to update customer profile'));
    }
  };

  const openAddressModal = (existing = null) => {
    setEditingAddress(existing);
    setAddrErrors({});
    setAddrServerError('');
    setAddrForm(
      existing
        ? {
            addressType: existing.addressType || 'home',
            addressLine1: existing.addressLine1 || '',
            addressLine2: existing.addressLine2 || '',
            city: existing.city || '',
            state: existing.state || '',
            postalCode: existing.postalCode || '',
            countryCode: existing.countryCode || 'US',
            isPrimary: Boolean(existing.isPrimary),
          }
        : {
            addressType: 'home',
            addressLine1: '',
            addressLine2: '',
            city: '',
            state: '',
            postalCode: '',
            countryCode: 'US',
            isPrimary: addresses.length === 0,
          },
    );
    setAddressModalOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddrServerError('');
    const nextErrors = {};
    if (!addrForm.addressLine1.trim()) {
      nextErrors.addressLine1 = 'Address Line 1 is required';
    }
    if (!addrForm.city.trim()) {
      nextErrors.city = 'City is required';
    }
    if (!/^[A-Za-z]{2}$/.test(addrForm.countryCode.trim())) {
      nextErrors.countryCode = '2-letter ISO code required';
    }
    if (Object.keys(nextErrors).length > 0) {
      setAddrErrors(nextErrors);
      return;
    }

    try {
      if (editingAddress) {
        await mutations.updateAddress.mutateAsync({
          customerId: customer.id,
          addressId: editingAddress.id,
          payload: addrForm,
        });
      } else {
        await mutations.addAddress.mutateAsync({
          customerId: customer.id,
          payload: addrForm,
        });
      }
      setAddressModalOpen(false);
    } catch (err) {
      setAddrServerError(extractErrMessage(err, 'Failed to save address'));
    }
  };

  const handleAddTag = async (tagToAdd = newTagName) => {
    const clean = String(tagToAdd || '').trim();
    if (!clean) {
      setTagError('Enter a tag name first');
      return;
    }
    setTagError('');
    try {
      await mutations.addTag.mutateAsync({
        customerId: customer.id,
        payload: { tagName: clean, tagColor: newTagColor },
      });
      setNewTagName('');
    } catch (err) {
      setTagError(extractErrMessage(err, 'Failed to add tag'));
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) {
      setNoteError('Note text cannot be empty');
      return;
    }
    setNoteError('');
    try {
      await mutations.addNote.mutateAsync({
        customerId: customer.id,
        payload: { noteText: noteText.trim(), visibility: noteVisibility },
      });
      setNoteText('');
    } catch (err) {
      setNoteError(extractErrMessage(err, 'Failed to append note'));
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview & Packages' },
    ...(canViewTimeline
      ? [{ id: 'timeline', label: 'Activity Timeline' }]
      : []),
    ...(canViewFavorites
      ? [{ id: 'favorites', label: 'Favorites' }]
      : []),
    { id: 'addresses', label: `Addresses (${addresses.length})` },
    { id: 'preferences', label: 'Preferences & Safety' },
    ...(perms.canViewNotes
      ? [{ id: 'notes', label: `Notes (${notes.length})` }]
      : []),
  ];

  const initials = (customer.fullName || 'CU')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          icon={ArrowLeft}
          onClick={() => navigate('/customers')}
        >
          Back to Directory
        </Button>
        {customer.mergeRedirect && (
          <Badge variant="warning">
            Redirected from merged record to {customer.customerCode}
          </Badge>
        )}
      </div>

      {/* Persistent Top Allergy Banner */}
      {customer.hasAllergyAlert && perms.canViewAllergyNotes && (
        <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-500/40 flex items-start gap-3">
          <ShieldAlert size={20} className="text-rose-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-500">
              Allergy & Safety Alert
            </p>
            <p className="text-xs text-[var(--text-primary)] mt-0.5 whitespace-pre-line">
              {prefs.allergyNotes}
            </p>
          </div>
        </div>
      )}

      {/* Hero Profile Header */}
      <Card className="overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-500/15 border border-primary-500/30 flex items-center justify-center text-primary-500 font-extrabold text-xl shrink-0">
              {customer.profilePhotoUrl ? (
                <img
                  src={customer.profilePhotoUrl}
                  alt={customer.fullName}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                initials
              )}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {customer.fullName}
                </h1>
                <span className="px-2 py-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-color)] text-xs font-mono text-[var(--text-muted)]">
                  {customer.customerCode}
                </span>
                <Badge variant={st.variant}>{st.label}</Badge>
                {customer.userId && (
                  <Badge variant="success">Portal Linked</Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                {customer.phoneNumber && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={13} />
                    {customer.phoneNormalized ||
                      `${customer.phoneCountryCode || ''} ${customer.phoneNumber}`}
                    {customer.phoneVerifiedAt && (
                      <BadgeCheck
                        size={14}
                        className="text-emerald-500"
                        title="Phone verified"
                      />
                    )}
                  </span>
                )}
                {customer.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={13} />
                    {customer.email}
                    {customer.emailVerifiedAt && (
                      <BadgeCheck
                        size={14}
                        className="text-emerald-500"
                        title="Email verified"
                      />
                    )}
                  </span>
                )}
                <span>
                  Branch:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {customer.registeredBranch?.name || 'Organization-wide'}
                  </strong>
                </span>
              </div>

              {/* Inline Tag Chips & Shared Tag Composer */}
              <div className="space-y-1.5 pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border border-[var(--border-color)]"
                      style={{
                        backgroundColor: `${tag.tagColor || '#8A4A52'}18`,
                        color: tag.tagColor || '#8A4A52',
                      }}
                    >
                      <Tag size={11} />
                      <span>{tag.tagName}</span>
                      {canManageTags && (
                        <button
                          type="button"
                          onClick={() =>
                            mutations.removeTag.mutate({
                              customerId: customer.id,
                              tagId: tag.id,
                            })
                          }
                          className="ml-0.5 hover:opacity-75"
                          title="Remove tag"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                {canManageTags && (
                  <div className="flex flex-wrap items-start gap-2 pt-1">
                    <div className="w-56">
                      <Input
                        value={newTagName}
                        maxLength={50}
                        showCharCount
                        list="customer-tag-suggestions"
                        placeholder="Add tag (e.g. VIP)..."
                        error={tagError}
                        onChange={(e) => {
                          setNewTagName(e.target.value);
                          setTagError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTag();
                          }
                        }}
                      />
                      <datalist id="customer-tag-suggestions">
                        {(tagSuggestionsQuery.data?.suggestions || []).map(
                          (s) => (
                            <option key={s.tagName} value={s.tagName} />
                          ),
                        )}
                      </datalist>
                    </div>
                    <div className="flex items-center gap-1 pt-2.5">
                      {TAG_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setNewTagColor(hex)}
                          className={`w-4 h-4 rounded-full border ${
                            newTagColor === hex
                              ? 'ring-2 ring-offset-1 ring-primary-500'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                          title={`Tag color ${hex}`}
                        />
                      ))}
                    </div>
                    <div className="pt-0.5">
                      <Button
                        size="sm"
                        variant="outline"
                        icon={Plus}
                        loading={mutations.addTag.isPending}
                        onClick={() => handleAddTag()}
                      >
                        Tag
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {perms.canEditProfile && (
              <Button variant="outline" icon={Edit} onClick={openEditModal}>
                Edit Profile
              </Button>
            )}
            {perms.canMerge && (
              <Button
                variant="outline"
                icon={GitMerge}
                onClick={() =>
                  navigate(`/customers/merge?survivingId=${customer.id}`)
                }
              >
                Merge Profile
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6">
          <UnderlineTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            showBorder
          />
        </div>
      </Card>

      {/* Module 16 Customer Lifetime Metrics Strip (RBAC gated) */}
      <CustomerLtvStrip
        customerId={customer.id}
        orgId={orgId}
        canViewMetrics={canViewMetrics}
        canReconcile={canReconcileMetrics}
      />

      {/* Tab 1: Overview & Embedded M12 Packages */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Profile & Verification" className="lg:col-span-1">
            <dl className="space-y-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Customer Code</dt>
                <dd className="font-mono font-semibold text-[var(--text-primary)]">
                  {customer.customerCode}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Gender</dt>
                <dd className="capitalize text-[var(--text-primary)]">
                  {customer.gender?.replace(/_/g, ' ') || 'Unspecified'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Date of Birth</dt>
                <dd className="text-[var(--text-primary)]">
                  {customer.dateOfBirth
                    ? String(customer.dateOfBirth).slice(0, 10)
                    : 'Not provided'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Source</dt>
                <dd className="capitalize text-[var(--text-primary)]">
                  {customer.registrationSource?.replace(/_/g, ' ')}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Marketing Opt-In</dt>
                <dd className="font-semibold text-[var(--text-primary)]">
                  {prefs.marketingOptIn ? 'Yes (Opted In)' : 'No (Opted Out)'}
                </dd>
              </div>
              {prefs.marketingOptInSource && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Consent Source</dt>
                  <dd className="text-[var(--text-primary)]">
                    {prefs.marketingOptInSource}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Created</dt>
                <dd className="text-[var(--text-primary)]">
                  {new Date(customer.createdAt).toLocaleDateString()}
                </dd>
              </div>
              {customer.leadOrigin && (
                <div
                  data-testid="customer-lead-origin"
                  className="pt-3 mt-2 border-t border-[var(--border-color)] space-y-1.5"
                >
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5" />
                    Converted from Lead
                  </dt>
                  <dd className="text-xs text-[var(--text-primary)] space-y-1">
                    <p>
                      Source:{' '}
                      <span className="font-semibold capitalize">
                        {String(customer.leadOrigin.leadSource || '').replace(
                          '_',
                          ' ',
                        )}
                      </span>
                      {customer.leadOrigin.sourceDetail
                        ? ` (${customer.leadOrigin.sourceDetail})`
                        : ''}
                    </p>
                    {customer.leadOrigin.interestedService?.name && (
                      <p className="text-[var(--text-muted)]">
                        Initial interest:{' '}
                        {customer.leadOrigin.interestedService.name}
                      </p>
                    )}
                    <Link
                      to={`/leads/${customer.leadOrigin.leadId}`}
                      className="inline-flex items-center gap-1 text-primary-500 font-semibold hover:underline"
                    >
                      View Original Lead
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </dd>
                </div>
              )}
            </dl>

            {perms.canEditProfile && (
              <div className="mt-5 pt-4 border-t border-[var(--border-color)] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Contact Verification
                </p>
                <div className="flex flex-wrap gap-2">
                  {customer.email && !customer.emailVerifiedAt && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={Mail}
                      loading={mutations.sendEmailVerify.isPending}
                      onClick={async () => {
                        setEmailTokenError('');
                        const res = await mutations.sendEmailVerify.mutateAsync(
                          customer.id,
                        );
                        setEmailTokenInput(res?.devToken || '');
                        setEmailTokenModal(true);
                      }}
                    >
                      Verify Email
                    </Button>
                  )}
                  {customer.phoneNumber && !customer.phoneVerifiedAt && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={Phone}
                      loading={mutations.sendPhoneVerify.isPending}
                      onClick={async () => {
                        setOtpError('');
                        const res = await mutations.sendPhoneVerify.mutateAsync(
                          customer.id,
                        );
                        setOtpInput(res?.devOtp || '');
                        setPhoneOtpModal(true);
                      }}
                    >
                      Verify Phone (OTP)
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>

          <div className="lg:col-span-2">
            <CustomerPackagesSection customerId={customer.id} />
          </div>
        </div>
      )}

      {/* Tab 2: Addresses */}
      {activeTab === 'addresses' && (
        <Card
          title="Saved Customer Addresses"
          headerAction={
            perms.canEditProfile && (
              <Button
                size="sm"
                variant="primary"
                icon={Plus}
                onClick={() => openAddressModal(null)}
              >
                Add Address
              </Button>
            )
          }
        >
          {addresses.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No saved addresses"
              description="Add up to 10 addresses with country-aware postal validation."
              actionLabel={
                perms.canEditProfile ? 'Add First Address' : undefined
              }
              onAction={
                perms.canEditProfile ? () => openAddressModal(null) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="neutral" className="capitalize">
                          {addr.addressType}
                        </Badge>
                        {addr.isPrimary && (
                          <Badge variant="success">
                            <Star size={10} className="mr-1" /> Primary
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs font-mono text-[var(--text-muted)]">
                        {addr.countryCode}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {addr.addressLine1}
                    </p>
                    {addr.addressLine2 && (
                      <p className="text-xs text-[var(--text-muted)]">
                        {addr.addressLine2}
                      </p>
                    )}
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      {[addr.city, addr.state, addr.postalCode]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>

                  {perms.canEditProfile && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                      {!addr.isPrimary && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            mutations.updateAddress.mutate({
                              customerId: customer.id,
                              addressId: addr.id,
                              payload: { isPrimary: true },
                            })
                          }
                        >
                          Make Primary
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Edit}
                        onClick={() => openAddressModal(addr)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2}
                        onClick={() =>
                          mutations.removeAddress.mutate({
                            customerId: customer.id,
                            addressId: addr.id,
                          })
                        }
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Preferences & Safety */}
      {activeTab === 'preferences' && (
        <Card title="Salon Preferences, Marketing Consent & Clinical Safety">
          <CustomerPreferencesForm
            key={`${customer.id}-${customer.updatedAt}`}
            customer={customer}
            prefs={prefs}
            perms={perms}
            isMarketingOnly={isMarketingOnly}
            branches={branches}
            staffList={staffList}
            onBranchChange={setSelectedPrefBranchId}
            mutations={mutations}
          />
        </Card>
      )}

      {/* Tab 4: Append-Only Notes */}
      {activeTab === 'notes' && perms.canViewNotes && (
        <Card title="Append-Only Customer Notes Timeline">
          {perms.canEditProfile && (
            <form onSubmit={handleAddNote} noValidate className="mb-6 space-y-3">
              <Textarea
                label="Add Note (Immutable once posted)"
                rows={3}
                maxLength={2000}
                showCharCount
                placeholder="Write service notes, styling preferences, or consultation reminders..."
                value={noteText}
                error={noteError}
                onChange={(e) => {
                  setNoteText(e.target.value);
                  setNoteError('');
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="w-56">
                  <CustomSelector
                    size="sm"
                    isSearchable={false}
                    isClearable={false}
                    value={noteVisibility}
                    onChange={(val) => setNoteVisibility(val || 'all_staff')}
                    options={[
                      { value: 'all_staff', label: 'Visible to All Staff' },
                      ...(perms.canCreateManagersOnlyNotes
                        ? [
                            {
                              value: 'managers_only',
                              label: 'Managers Only (Private)',
                            },
                          ]
                        : []),
                    ]}
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  icon={MessageSquarePlus}
                  loading={mutations.addNote.isPending}
                >
                  Append Note
                </Button>
              </div>
            </form>
          )}

          {notes.length === 0 ? (
            <EmptyState
              icon={MessageSquarePlus}
              title="No customer notes yet"
              description="Notes appended here are permanently attributed with author and timestamp."
            />
          ) : (
            <div className="space-y-3">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] mb-1.5">
                    <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                      <UserCheck size={13} className="text-primary-500" />
                      {n.createdBy?.displayName || 'Staff Member'}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          n.visibility === 'managers_only' ? 'warning' : 'neutral'
                        }
                      >
                        {n.visibility === 'managers_only'
                          ? 'Managers Only'
                          : 'All Staff'}
                      </Badge>
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--text-primary)] whitespace-pre-line">
                    {n.noteText}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Module 16 CRM Timeline Tab */}
      {activeTab === 'timeline' && canViewTimeline && (
        <CustomerTimelineTab
          mode="staff"
          customerId={customer.id}
          orgId={orgId}
        />
      )}

      {/* Module 16 CRM Favorites Tab */}
      {activeTab === 'favorites' && canViewFavorites && (
        <CustomerFavoritesTab
          mode="staff"
          customerId={customer.id}
          orgId={orgId}
          canManage={canManageFavorites}
        />
      )}

      {/* Edit Profile Modal */}
      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Customer Profile"
        size="medium"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-customer-form"
              variant="primary"
              loading={mutations.update.isPending}
            >
              Save Changes
            </Button>
          </div>
        }
      >
        <form
          id="edit-customer-form"
          onSubmit={handleSaveEdit}
          noValidate
          className="space-y-4"
        >
          {editServerError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
            >
              {editServerError}
            </div>
          )}
          <Input
            label="Full Name"
            required
            maxLength={150}
            showCharCount
            value={editForm.fullName || ''}
            error={editErrors.fullName}
            onChange={(e) => {
              setEditForm((p) => ({ ...p, fullName: e.target.value }));
              setEditErrors((p) => ({ ...p, fullName: undefined }));
            }}
          />
          <Input
            label="Email Address"
            type="email"
            maxLength={150}
            showCharCount
            value={editForm.email || ''}
            error={editErrors.email}
            onChange={(e) => {
              setEditForm((p) => ({ ...p, email: e.target.value }));
              setEditErrors((p) => ({ ...p, email: undefined }));
            }}
            helperText="Changing email resets only email verification."
          />
          <div className="grid grid-cols-3 gap-2">
            <Input
              label="Code"
              maxLength={8}
              showCharCount
              value={editForm.phoneCountryCode || '+1'}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, phoneCountryCode: e.target.value }))
              }
            />
            <div className="col-span-2">
              <Input
                label="Phone Number"
                maxLength={20}
                showCharCount
                value={editForm.phoneNumber || ''}
                error={editErrors.phoneNumber}
                onChange={(e) => {
                  setEditForm((p) => ({ ...p, phoneNumber: e.target.value }));
                  setEditErrors((p) => ({ ...p, phoneNumber: undefined }));
                }}
                helperText="Changing phone resets only phone verification."
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DatePicker
              label="Date of Birth"
              value={editForm.dateOfBirth || ''}
              maxDate={todayIso}
              minYear={1925}
              onChange={(_, iso) =>
                setEditForm((p) => ({ ...p, dateOfBirth: iso || '' }))
              }
            />
            <CustomSelector
              label="Gender"
              isSearchable={false}
              value={editForm.gender || ''}
              placeholder="Unspecified"
              onChange={(val) =>
                setEditForm((p) => ({ ...p, gender: val || '' }))
              }
              options={[
                { value: '', label: 'Unspecified' },
                { value: 'female', label: 'Female' },
                { value: 'male', label: 'Male' },
                { value: 'other', label: 'Other' },
                { value: 'prefer_not_to_say', label: 'Prefer not to say' },
              ]}
            />
          </div>
          <CustomSelector
            label="Registered Branch"
            value={editForm.registeredBranchId || ''}
            placeholder="Organization-wide (None)"
            onChange={(val) =>
              setEditForm((p) => ({ ...p, registeredBranchId: val || '' }))
            }
            options={[
              { value: '', label: 'Organization-wide (None)' },
              ...(Array.isArray(branches)
                ? branches.map((b) => ({ value: b.id, label: b.name }))
                : []),
            ]}
          />
          <MediaUpload
            label="Profile Photo"
            folder="customers"
            aspectRatio="compact"
            value={editForm.profilePhotoUrl || ''}
            onChange={(url) =>
              setEditForm((p) => ({ ...p, profilePhotoUrl: url || '' }))
            }
          />
        </form>
      </Modal>

      {/* Address Modal */}
      <Modal
        isOpen={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
        title={editingAddress ? 'Edit Address' : 'Add Customer Address'}
        size="medium"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddressModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="customer-address-form"
              variant="primary"
              loading={
                mutations.addAddress.isPending ||
                mutations.updateAddress.isPending
              }
            >
              Save Address
            </Button>
          </div>
        }
      >
        <form
          id="customer-address-form"
          onSubmit={handleSaveAddress}
          noValidate
          className="space-y-4"
        >
          {addrServerError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
            >
              {addrServerError}
            </div>
          )}
          <AddressAutocompleteInput
            countryCode={addrForm.countryCode}
            onSelectAddress={(picked) => {
              setAddrForm((p) => ({
                ...p,
                addressLine1: picked.addressLine1 || p.addressLine1,
                addressLine2: picked.addressLine2 || p.addressLine2,
                city: picked.city || p.city,
                state: picked.state || p.state,
                postalCode: picked.postalCode || p.postalCode,
                countryCode: picked.countryCode || p.countryCode,
              }));
              setAddrErrors({});
            }}
          />
          <div className="grid grid-cols-2 gap-3">
            <CustomSelector
              label="Type"
              isSearchable={false}
              isClearable={false}
              value={addrForm.addressType}
              onChange={(val) =>
                setAddrForm((p) => ({ ...p, addressType: val || 'home' }))
              }
              options={[
                { value: 'home', label: 'Home' },
                { value: 'work', label: 'Work' },
                { value: 'other', label: 'Other' },
              ]}
            />
            <Input
              label="Country (ISO-2)"
              required
              maxLength={2}
              showCharCount
              value={addrForm.countryCode}
              error={addrErrors.countryCode}
              onChange={(e) => {
                setAddrForm((p) => ({
                  ...p,
                  countryCode: e.target.value.toUpperCase(),
                }));
                setAddrErrors((p) => ({ ...p, countryCode: undefined }));
              }}
            />
          </div>
          <Input
            label="Address Line 1"
            required
            maxLength={200}
            showCharCount
            value={addrForm.addressLine1}
            error={addrErrors.addressLine1}
            onChange={(e) => {
              setAddrForm((p) => ({ ...p, addressLine1: e.target.value }));
              setAddrErrors((p) => ({ ...p, addressLine1: undefined }));
            }}
          />
          <Input
            label="Address Line 2"
            maxLength={200}
            showCharCount
            value={addrForm.addressLine2}
            onChange={(e) =>
              setAddrForm((p) => ({ ...p, addressLine2: e.target.value }))
            }
          />
          <div className="grid grid-cols-3 gap-2">
            <Input
              label="City"
              required
              maxLength={80}
              showCharCount
              value={addrForm.city}
              error={addrErrors.city}
              onChange={(e) => {
                setAddrForm((p) => ({ ...p, city: e.target.value }));
                setAddrErrors((p) => ({ ...p, city: undefined }));
              }}
            />
            <Input
              label="State"
              maxLength={80}
              showCharCount
              value={addrForm.state}
              onChange={(e) =>
                setAddrForm((p) => ({ ...p, state: e.target.value }))
              }
            />
            <Input
              label="Postal Code"
              maxLength={20}
              showCharCount
              value={addrForm.postalCode}
              error={addrErrors.postalCode}
              onChange={(e) => {
                setAddrForm((p) => ({ ...p, postalCode: e.target.value }));
                setAddrErrors((p) => ({ ...p, postalCode: undefined }));
              }}
            />
          </div>
          <Toggle
            size="sm"
            checked={addrForm.isPrimary}
            onChange={(checked) =>
              setAddrForm((p) => ({ ...p, isPrimary: checked }))
            }
            label="Set as primary address"
          />
        </form>
      </Modal>

      {/* Email Verification Token Confirm Modal */}
      <Modal
        isOpen={emailTokenModal}
        onClose={() => setEmailTokenModal(false)}
        title="Confirm Customer Email Verification"
        size="small"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEmailTokenModal(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              loading={mutations.confirmEmailVerify.isPending}
              onClick={async () => {
                if (!emailTokenInput.trim()) {
                  setEmailTokenError('Verification token is required');
                  return;
                }
                setEmailTokenError('');
                try {
                  await mutations.confirmEmailVerify.mutateAsync(
                    emailTokenInput.trim(),
                  );
                  setEmailTokenModal(false);
                } catch (err) {
                  setEmailTokenError(
                    extractErrMessage(err, 'Invalid or expired verification token'),
                  );
                }
              }}
            >
              Verify Email
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-[var(--text-muted)]">
            Paste the customer email verification token below (or pre-filled in
            sandbox mode).
          </p>
          <Input
            label="Verification Token"
            maxLength={1024}
            showCharCount
            value={emailTokenInput}
            error={emailTokenError}
            onChange={(e) => {
              setEmailTokenInput(e.target.value);
              setEmailTokenError('');
            }}
          />
        </div>
      </Modal>

      {/* Phone OTP Confirm Modal */}
      <Modal
        isOpen={phoneOtpModal}
        onClose={() => setPhoneOtpModal(false)}
        title="Confirm Phone OTP Verification"
        size="small"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPhoneOtpModal(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              loading={mutations.confirmPhoneVerify.isPending}
              onClick={async () => {
                if (!otpInput.trim()) {
                  setOtpError('OTP code is required');
                  return;
                }
                setOtpError('');
                try {
                  await mutations.confirmPhoneVerify.mutateAsync({
                    id: customer.id,
                    otp: otpInput.trim(),
                  });
                  setPhoneOtpModal(false);
                } catch (err) {
                  setOtpError(extractErrMessage(err, 'Invalid or expired OTP'));
                }
              }}
            >
              Verify Phone
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-[var(--text-muted)]">
            Enter the 6-digit sandbox OTP generated for this customer&apos;s
            phone number.
          </p>
          <Input
            label="6-Digit OTP"
            maxLength={20}
            showCharCount
            value={otpInput}
            error={otpError}
            onChange={(e) => {
              setOtpInput(e.target.value);
              setOtpError('');
            }}
          />
        </div>
      </Modal>
    </div>
  );
}
