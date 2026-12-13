import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit,
  Link as LinkIcon,
  MapPin,
  Plus,
  Save,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import Skeleton from '../../../components/shared/Skeleton';
import EmptyState from '../../../components/shared/EmptyState';
import ErrorMessage from '../../../components/shared/ErrorMessage';
import { Input } from '../../../components/shared/Input';
import CustomSelector from '../../../components/shared/CustomSelector';
import DatePicker from '../../../components/shared/DatePicker';
import MediaUpload from '../../../components/shared/MediaUpload';
import Toggle from '../../../components/shared/Toggle';
import { Modal } from '../../../components/shared/Modal';
import { UnderlineTabs } from '../../../components/shared/UnderlineTabs';
import { usePermission } from '../../../hooks/usePermission';
import AddressAutocompleteInput from '../components/AddressAutocompleteInput';
import { CustomerTimelineTab } from '../components/CustomerTimelineTab';
import { CustomerFavoritesTab } from '../components/CustomerFavoritesTab';
import { usePortalCrm, usePortalProfile } from '../hooks/useCustomers';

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

function PortalProfileForm({ profile, branches, updateProfile }) {
  const prefs = profile.customerPreferences || {};
  const todayIso = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    fullName: profile.fullName || '',
    phoneCountryCode: profile.phoneCountryCode || '+1',
    phoneNumber: profile.phoneNumber || '',
    dateOfBirth: profile.dateOfBirth
      ? String(profile.dateOfBirth).slice(0, 10)
      : '',
    gender: profile.gender || '',
    preferredBranchId: prefs.preferredBranchId || '',
    preferredCommunicationChannel:
      prefs.preferredCommunicationChannel || 'sms',
    languagePreference: prefs.languagePreference || 'en',
    marketingOptIn: Boolean(prefs.marketingOptIn),
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};
    const cleanName = form.fullName.trim();
    const cleanPhone = form.phoneNumber.trim();

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters';
    }
    if (cleanPhone && !/^[+\d\s\-()]{6,20}$/.test(cleanPhone)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await updateProfile.mutateAsync({
        fullName: cleanName,
        phoneCountryCode: form.phoneCountryCode.trim() || '+1',
        phoneNumber: cleanPhone || null,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender || null,
        preferredBranchId: form.preferredBranchId || null,
        preferredCommunicationChannel: form.preferredCommunicationChannel,
        languagePreference: form.languagePreference || 'en',
        marketingOptIn: Boolean(form.marketingOptIn),
      });
    } catch (err) {
      setServerError(extractErrMessage(err, 'Failed to update profile'));
    }
  };

  return (
    <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
      {serverError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
        >
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Input
          label="Full Name"
          required
          maxLength={150}
          showCharCount
          value={form.fullName}
          error={errors.fullName}
          onChange={(e) => {
            setForm((p) => ({ ...p, fullName: e.target.value }));
            setErrors((p) => ({ ...p, fullName: undefined }));
          }}
        />
        <div className="grid grid-cols-3 gap-2">
          <Input
            label="Code"
            maxLength={8}
            showCharCount
            value={form.phoneCountryCode}
            onChange={(e) =>
              setForm((p) => ({ ...p, phoneCountryCode: e.target.value }))
            }
          />
          <div className="col-span-2">
            <Input
              label="Phone Number"
              maxLength={20}
              showCharCount
              value={form.phoneNumber}
              error={errors.phoneNumber}
              onChange={(e) => {
                setForm((p) => ({ ...p, phoneNumber: e.target.value }));
                setErrors((p) => ({ ...p, phoneNumber: undefined }));
              }}
            />
          </div>
        </div>
        <DatePicker
          label="Date of Birth"
          value={form.dateOfBirth}
          maxDate={todayIso}
          minYear={1925}
          placeholder="Select date of birth"
          onChange={(_, iso) =>
            setForm((p) => ({ ...p, dateOfBirth: iso || '' }))
          }
        />
        <CustomSelector
          label="Gender"
          isSearchable={false}
          value={form.gender}
          placeholder="Unspecified"
          onChange={(val) => setForm((p) => ({ ...p, gender: val || '' }))}
          options={[
            { value: '', label: 'Unspecified' },
            { value: 'female', label: 'Female' },
            { value: 'male', label: 'Male' },
            { value: 'other', label: 'Other' },
            { value: 'prefer_not_to_say', label: 'Prefer not to say' },
          ]}
        />
        <CustomSelector
          label="Preferred Salon Branch"
          value={form.preferredBranchId}
          placeholder="Any Branch"
          onChange={(val) =>
            setForm((p) => ({ ...p, preferredBranchId: val || '' }))
          }
          options={[
            { value: '', label: 'Any Branch' },
            ...branches.map((b) => ({ value: b.id, label: b.name })),
          ]}
        />
        <CustomSelector
          label="Preferred Notification Channel"
          isSearchable={false}
          isClearable={false}
          value={form.preferredCommunicationChannel}
          onChange={(val) =>
            setForm((p) => ({
              ...p,
              preferredCommunicationChannel: val || 'sms',
            }))
          }
          options={[
            { value: 'sms', label: 'SMS' },
            { value: 'email', label: 'Email' },
            { value: 'whatsapp', label: 'WhatsApp' },
            { value: 'push', label: 'Push Notification' },
            { value: 'none', label: 'None' },
          ]}
        />
      </div>

      <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
        <Toggle
          size="sm"
          checked={form.marketingOptIn}
          onChange={(checked) =>
            setForm((p) => ({ ...p, marketingOptIn: checked }))
          }
          label="Promotional Offers & Salon Newsletters"
          description="Receive seasonal promotions, loyalty updates, and exclusive offers."
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          icon={Save}
          loading={updateProfile.isPending}
        >
          Save Profile Changes
        </Button>
      </div>
    </form>
  );
}

export default function CustomerPortalProfilePage() {
  const { can } = usePermission();
  const {
    profileQuery,
    updateProfile,
    addAddress,
    updateAddress,
    removeAddress,
  } = usePortalProfile();
  const portalCrm = usePortalCrm({}, Boolean(profileQuery.data?.profile));
  const [portalTab, setPortalTab] = useState('profile');

  const profile = profileQuery.data?.profile;
  const branches = profileQuery.data?.branches || [];

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);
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

  if (profileQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (profileQuery.isError) {
    const errCode =
      profileQuery.error?.response?.data?.error?.code ||
      profileQuery.error?.code;
    if (errCode === 'PORTAL_CUSTOMER_NOT_LINKED') {
      return (
        <div className="space-y-6">
          <PageHeader
            title="My Customer Profile"
            description="Manage your salon profile, communication preferences, and saved addresses."
          />
          <Card>
            <EmptyState
              icon={LinkIcon}
              title="Link Your Existing Salon Profile"
              description="Your login is not linked to an existing CRM customer profile yet. Verify ownership via OTP on your My Packages portal page or ask the salon front desk to assist."
              actionLabel="Go to My Packages & Link Account"
              onAction={() => {
                window.location.href = '/portal/packages';
              }}
            />
          </Card>
        </div>
      );
    }

    return (
      <ErrorMessage
        title="Unable to load your profile"
        message={profileQuery.error?.message || 'Error loading portal profile.'}
        onRetry={() => profileQuery.refetch()}
      />
    );
  }

  if (!profile) return null;

  const addresses = profile.customerAddresses || [];

  const openAddrModal = (addr = null) => {
    setEditingAddr(addr);
    setAddrErrors({});
    setAddrServerError('');
    setAddrForm(
      addr
        ? {
            addressType: addr.addressType || 'home',
            addressLine1: addr.addressLine1 || '',
            addressLine2: addr.addressLine2 || '',
            city: addr.city || '',
            state: addr.state || '',
            postalCode: addr.postalCode || '',
            countryCode: addr.countryCode || 'US',
            isPrimary: Boolean(addr.isPrimary),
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
    setAddrModalOpen(true);
  };

  const handleSaveAddr = async (e) => {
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
      if (editingAddr) {
        await updateAddress.mutateAsync({
          addressId: editingAddr.id,
          payload: addrForm,
        });
      } else {
        await addAddress.mutateAsync(addrForm);
      }
      setAddrModalOpen(false);
    } catch (err) {
      setAddrServerError(extractErrMessage(err, 'Failed to save address'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Customer Profile"
        description="Update your contact details, marketing consent, and saved delivery or home addresses."
        action={
          <Link
            to="/portal/packages"
            className="text-xs font-semibold text-primary-500 hover:underline"
          >
            View My Service Packages →
          </Link>
        }
      />

      <Card>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-500/15 border border-primary-500/30 flex items-center justify-center overflow-hidden text-primary-500 shrink-0">
              {profile.profilePhotoUrl ? (
                <img
                  src={profile.profilePhotoUrl}
                  alt={profile.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={26} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  {profile.fullName}
                </h2>
                <Badge variant="neutral">{profile.customerCode}</Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {profile.email}
              </p>
              {portalCrm.summaryQuery.data && (
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[var(--text-muted)]">
                  <span>
                    Active Packages:{' '}
                    <strong className="text-[var(--text-primary)]">
                      {portalCrm.summaryQuery.data.activePackagesCount ?? 0}
                    </strong>
                  </span>
                  <span>
                    Saved Favorites:{' '}
                    <strong className="text-[var(--text-primary)]">
                      {portalCrm.summaryQuery.data.favoritesCount ?? 0}
                    </strong>
                  </span>
                  <span>
                    Total Spend:{' '}
                    <strong className="text-[var(--text-primary)]">
                      {portalCrm.summaryQuery.data.currencyCode || 'INR'}{' '}
                      {Number(portalCrm.summaryQuery.data.totalSpendAmount ?? 0).toFixed(
                        portalCrm.summaryQuery.data.currencyDecimalPlaces === 0 ? 0 : 2,
                      )}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </div>

          <MediaUpload
            label="Profile Photo"
            folder="customers"
            aspectRatio="compact"
            value={profile.profilePhotoUrl || ''}
            onChange={(url) =>
              updateProfile.mutate({ profilePhotoUrl: url || null })
            }
          />
        </div>

        <div className="mt-5">
          <UnderlineTabs
            tabs={[
              { id: 'profile', label: 'Profile & Addresses' },
              { id: 'timeline', label: 'Activity Timeline' },
              { id: 'favorites', label: 'My Favorites' },
            ]}
            activeTab={portalTab}
            onChange={setPortalTab}
            showBorder
          />
        </div>
      </Card>

      {portalTab === 'timeline' && (
        <CustomerTimelineTab mode="portal" />
      )}

      {portalTab === 'favorites' && (
        <CustomerFavoritesTab
          mode="portal"
          canManage={can('customer_crm.customer_update')}
        />
      )}

      {portalTab === 'profile' && (
        <>
          <Card title="Personal Information & Consent">
            <PortalProfileForm
              key={`${profile.id}-${profile.customerPreferences?.marketingOptIn}`}
              profile={profile}
              branches={branches}
              updateProfile={updateProfile}
            />
          </Card>

          <Card
            title="My Saved Addresses"
        headerAction={
          <Button
            size="sm"
            variant="primary"
            icon={Plus}
            onClick={() => openAddrModal(null)}
          >
            Add Address
          </Button>
        }
      >
        {addresses.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No addresses saved yet"
            description="Save your home or work address for faster doorstep or branch service."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Badge variant="neutral" className="capitalize">
                      {addr.addressType}
                    </Badge>
                    {addr.isPrimary && (
                      <Badge variant="success">
                        <Star size={10} className="mr-1" /> Primary
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {addr.addressLine1}
                  </p>
                  {addr.addressLine2 && (
                    <p className="text-xs text-[var(--text-muted)]">
                      {addr.addressLine2}
                    </p>
                  )}
                  <p className="text-xs text-[var(--text-muted)]">
                    {[addr.city, addr.state, addr.postalCode, addr.countryCode]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Edit}
                    onClick={() => openAddrModal(addr)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    onClick={() => removeAddress.mutate(addr.id)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
        </>
      )}

      <Modal
        isOpen={addrModalOpen}
        onClose={() => setAddrModalOpen(false)}
        title={editingAddr ? 'Edit Saved Address' : 'Add Saved Address'}
        size="medium"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddrModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="portal-address-form"
              variant="primary"
              loading={addAddress.isPending || updateAddress.isPending}
            >
              Save Address
            </Button>
          </div>
        }
      >
        <form
          id="portal-address-form"
          onSubmit={handleSaveAddr}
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
            label="Make primary address"
          />
        </form>
      </Modal>
    </div>
  );
}
