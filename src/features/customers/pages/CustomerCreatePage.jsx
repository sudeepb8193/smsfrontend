import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  ExternalLink,
  UserPlus,
} from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader/PageHeader';
import Card from '../../../components/shared/Card';
import Button from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import CustomSelector from '../../../components/shared/CustomSelector';
import DatePicker from '../../../components/shared/DatePicker';
import MediaUpload from '../../../components/shared/MediaUpload';
import Toggle from '../../../components/shared/Toggle';
import { Textarea } from '../../../components/shared/Textarea';
import { useAuth } from '../../auth/hooks/useAuth';
import { useBranch } from '../../branch/context/BranchContext';
import { lookupStaff } from '../api/customersApi';
import {
  useCustomerMutations,
  useDuplicateCheck,
} from '../hooks/useCustomers';
import AddressAutocompleteInput from '../components/AddressAutocompleteInput';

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

export default function CustomerCreatePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { branches, currentBranch } = useBranch();
  const orgId = user?.organizationId;
  const activeBranchId = currentBranch?.id || '';
  const todayIso = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneCountryCode: '+1',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    profilePhotoUrl: '',
    registrationSource: 'walk_in',
    registeredBranchId: activeBranchId,
    preferredBranchId: activeBranchId,
    preferredStaffId: '',
    preferredCommunicationChannel: 'sms',
    languagePreference: 'en',
    marketingOptIn: false,
    allergyNotes: '',
    patchTestOnFile: false,
    tagsText: '',
    includeAddress: false,
    addressType: 'home',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    countryCode: 'US',
    confirmFuzzyDuplicate: false,
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [debouncedLookup, setDebouncedLookup] = useState({
    email: '',
    phoneNumber: '',
    phoneCountryCode: '+1',
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedLookup({
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        phoneCountryCode: form.phoneCountryCode.trim() || '+1',
      });
    }, 350);
    return () => clearTimeout(t);
  }, [form.email, form.phoneNumber, form.phoneCountryCode]);

  const effectiveRegBranchId = activeBranchId || form.registeredBranchId;

  const dupQuery = useDuplicateCheck(
    {
      ...debouncedLookup,
      registeredBranchId: effectiveRegBranchId || undefined,
    },
    orgId,
  );

  const staffQuery = useQuery({
    queryKey: ['staff', 'lookup', orgId, form.preferredBranchId],
    queryFn: () => lookupStaff(form.preferredBranchId || undefined, orgId),
    enabled: Boolean(orgId),
  });

  const staffList =
    staffQuery.data?.items || staffQuery.data?.data || staffQuery.data || [];

  const { create } = useCustomerMutations(orgId);

  const exactMatches = dupQuery.data?.exactMatches || [];
  const fuzzyWarnings = dupQuery.data?.fuzzyPhoneWarnings || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};

    const cleanName = form.fullName.trim();
    const cleanEmail = form.email.trim();
    const cleanPhone = form.phoneNumber.trim();

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters';
    }

    if (!cleanPhone && !cleanEmail) {
      nextErrors.phoneNumber = 'Provide a phone number or email address';
      nextErrors.email = 'Provide a phone number or email address';
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (cleanPhone && !/^[+\d\s\-()]{6,20}$/.test(cleanPhone)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number';
    }

    if (form.includeAddress) {
      if (!form.addressLine1.trim()) {
        nextErrors.addressLine1 = 'Address Line 1 is required';
      }
      if (!form.city.trim()) {
        nextErrors.city = 'City is required';
      }
      if (!/^[A-Za-z]{2}$/.test(form.countryCode.trim())) {
        nextErrors.countryCode = '2-letter ISO code required';
      }
    }

    if (exactMatches.length > 0) {
      setServerError(
        'An exact duplicate profile exists for that email or phone number.',
      );
      return;
    }

    if (fuzzyWarnings.length > 0 && !form.confirmFuzzyDuplicate) {
      nextErrors.confirmFuzzyDuplicate =
        'Confirm distinct customer before saving';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setServerError('Please review and fix the highlighted fields.');
      return;
    }

    const tags = form.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      fullName: cleanName,
      email: cleanEmail || undefined,
      phoneCountryCode: form.phoneCountryCode.trim() || '+1',
      phoneNumber: cleanPhone || undefined,
      dateOfBirth: form.dateOfBirth || undefined,
      gender: form.gender || undefined,
      profilePhotoUrl: form.profilePhotoUrl.trim() || undefined,
      registrationSource: form.registrationSource || 'walk_in',
      registeredBranchId: effectiveRegBranchId || undefined,
      preferredBranchId: form.preferredBranchId || undefined,
      preferredStaffId: form.preferredStaffId || undefined,
      preferredCommunicationChannel: form.preferredCommunicationChannel || 'sms',
      languagePreference: form.languagePreference.trim() || 'en',
      marketingOptIn: Boolean(form.marketingOptIn),
      allergyNotes: form.allergyNotes.trim() || undefined,
      patchTestOnFile: Boolean(form.patchTestOnFile),
      tags: tags.length > 0 ? tags : undefined,
      confirmFuzzyDuplicate: Boolean(form.confirmFuzzyDuplicate),
      ...(form.includeAddress
        ? {
            address: {
              addressType: form.addressType,
              addressLine1: form.addressLine1.trim(),
              addressLine2: form.addressLine2.trim() || undefined,
              city: form.city.trim(),
              state: form.state.trim() || undefined,
              postalCode: form.postalCode.trim() || undefined,
              countryCode: form.countryCode.trim().toUpperCase(),
            },
          }
        : {}),
    };

    try {
      const created = await create.mutateAsync(payload);
      navigate(`/customers/${created.id}`);
    } catch (err) {
      setServerError(extractErrMessage(err, 'Failed to create customer'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Register New Customer"
        description="Create a full multi-branch client profile with contact normalization, preferences, and safety notes."
        action={
          <Button
            variant="ghost"
            icon={ArrowLeft}
            onClick={() => navigate('/customers')}
          >
            Back to Directory
          </Button>
        }
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {serverError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
          >
            {serverError}
          </div>
        )}

        <Card title="1. Core Identity & Contact">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              label="Full Name"
              required
              maxLength={150}
              showCharCount
              placeholder="Client full name"
              value={form.fullName}
              error={errors.fullName}
              onChange={(e) => {
                setForm((p) => ({ ...p, fullName: e.target.value }));
                setErrors((p) => ({ ...p, fullName: undefined }));
              }}
            />
            <Input
              label="Email Address"
              type="email"
              maxLength={150}
              showCharCount
              placeholder="client@example.com"
              value={form.email}
              error={errors.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }));
                setErrors((p) => ({ ...p, email: undefined }));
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
                  placeholder="9876543210"
                  value={form.phoneNumber}
                  error={errors.phoneNumber}
                  onChange={(e) => {
                    setForm((p) => ({
                      ...p,
                      phoneNumber: e.target.value,
                      confirmFuzzyDuplicate: false,
                    }));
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
              label="Registration Source"
              isSearchable={false}
              isClearable={false}
              value={form.registrationSource}
              onChange={(val) =>
                setForm((p) => ({
                  ...p,
                  registrationSource: val || 'walk_in',
                }))
              }
              options={[
                { value: 'walk_in', label: 'Walk-in' },
                { value: 'staff_added', label: 'Staff Added' },
                { value: 'phone', label: 'Phone Booking' },
                { value: 'online_portal', label: 'Online Portal' },
                { value: 'import', label: 'Import' },
              ]}
            />

            {currentBranch?.id ? (
              <div>
                <label className="text-xs font-semibold text-[var(--text-primary)] block mb-1.5">
                  Registered Branch (Topbar Active)
                </label>
                <div className="flex items-center gap-2 h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)]">
                  <Building2 size={14} className="text-primary-500 shrink-0" />
                  <span className="truncate">{currentBranch.name}</span>
                </div>
              </div>
            ) : (
              <CustomSelector
                label="Registered Branch"
                value={form.registeredBranchId}
                placeholder="Organization-wide (Optional)"
                onChange={(val) =>
                  setForm((p) => ({ ...p, registeredBranchId: val || '' }))
                }
                options={[
                  { value: '', label: 'Organization-wide (Optional)' },
                  ...(Array.isArray(branches)
                    ? branches.map((b) => ({ value: b.id, label: b.name }))
                    : []),
                ]}
              />
            )}

            <div className="md:col-span-2">
              <Input
                label="Initial Tags (Comma Separated)"
                maxLength={200}
                showCharCount
                placeholder="e.g. VIP, Curly Hair, Bridal"
                value={form.tagsText}
                onChange={(e) =>
                  setForm((p) => ({ ...p, tagsText: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="mt-4 max-w-md">
            <MediaUpload
              label="Customer Photo (Optional)"
              folder="customers"
              aspectRatio="compact"
              value={form.profilePhotoUrl}
              onChange={(url) =>
                setForm((p) => ({ ...p, profilePhotoUrl: url || '' }))
              }
            />
          </div>

          {exactMatches.length > 0 && (
            <div className="mt-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
              <div className="flex items-center gap-2 text-rose-500 text-xs font-bold">
                <AlertTriangle size={15} />
                <span>Exact duplicate match found in your organization</span>
              </div>
              {exactMatches.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between text-xs bg-[var(--bg-surface)] px-3 py-2 rounded-lg border border-[var(--border-color)]"
                >
                  <span>
                    <strong>{m.fullName}</strong> ({m.customerCode}) —{' '}
                    {m.email || m.phoneNormalized || m.phoneNumber}
                  </span>
                  <Link
                    to={`/customers/${m.id}`}
                    className="inline-flex items-center gap-1 text-primary-500 font-semibold hover:underline"
                  >
                    Open Existing <ExternalLink size={12} />
                  </Link>
                </div>
              ))}
            </div>
          )}

          {exactMatches.length === 0 && fuzzyWarnings.length > 0 && (
            <div className="mt-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
              <div className="flex items-center gap-2 text-amber-500 text-xs font-bold">
                <AlertTriangle size={15} />
                <span>Fuzzy phone match detected — review before saving</span>
              </div>
              {fuzzyWarnings.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between text-xs bg-[var(--bg-surface)] px-3 py-2 rounded-lg border border-[var(--border-color)]"
                >
                  <span>
                    <strong>{m.fullName}</strong> ({m.customerCode}) —{' '}
                    {m.phoneNormalized || m.phoneNumber}
                  </span>
                  <Link
                    to={`/customers/${m.id}`}
                    className="inline-flex items-center gap-1 text-primary-500 font-semibold hover:underline"
                  >
                    Inspect <ExternalLink size={12} />
                  </Link>
                </div>
              ))}
              <div className="pt-1 space-y-1">
                <Toggle
                  size="sm"
                  checked={form.confirmFuzzyDuplicate}
                  onChange={(checked) => {
                    setForm((p) => ({
                      ...p,
                      confirmFuzzyDuplicate: checked,
                    }));
                    setErrors((p) => ({
                      ...p,
                      confirmFuzzyDuplicate: undefined,
                    }));
                  }}
                  label="Confirm distinct customer"
                  description="Proceed with creating a separate record after reviewing warning."
                />
                {errors.confirmFuzzyDuplicate && (
                  <p role="alert" className="text-xs text-rose-500 font-medium">
                    {errors.confirmFuzzyDuplicate}
                  </p>
                )}
              </div>
            </div>
          )}
        </Card>

        <Card title="2. Preferences, Allergies & Consent">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <CustomSelector
              label="Preferred Branch"
              value={form.preferredBranchId}
              placeholder="Any Branch"
              onChange={(val) =>
                setForm((p) => ({
                  ...p,
                  preferredBranchId: val || '',
                  preferredStaffId: '',
                }))
              }
              options={[
                { value: '', label: 'Any Branch' },
                ...(Array.isArray(branches)
                  ? branches.map((b) => ({ value: b.id, label: b.name }))
                  : []),
              ]}
            />
            <CustomSelector
              label="Preferred Stylist"
              value={form.preferredStaffId}
              placeholder="No Preference"
              onChange={(val) =>
                setForm((p) => ({ ...p, preferredStaffId: val || '' }))
              }
              options={[
                { value: '', label: 'No Preference' },
                ...(Array.isArray(staffList)
                  ? staffList.map((s) => ({ value: s.id, label: s.fullName }))
                  : []),
              ]}
            />
            <CustomSelector
              label="Preferred Channel"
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
            <Input
              label="Language"
              maxLength={10}
              showCharCount
              value={form.languagePreference}
              onChange={(e) =>
                setForm((p) => ({ ...p, languagePreference: e.target.value }))
              }
              placeholder="en"
            />
          </div>

          <div className="mt-4 space-y-4">
            <Textarea
              label="Allergies & Chemical Sensitivity Warnings"
              rows={3}
              maxLength={2000}
              showCharCount
              placeholder="e.g. PPD hair dye allergy, sensitive scalp..."
              value={form.allergyNotes}
              onChange={(e) =>
                setForm((p) => ({ ...p, allergyNotes: e.target.value }))
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
                <Toggle
                  size="sm"
                  checked={form.patchTestOnFile}
                  onChange={(checked) =>
                    setForm((p) => ({ ...p, patchTestOnFile: checked }))
                  }
                  label="Patch test recorded on file"
                  description="Flag whether allergy sensitivity patch testing has been verified."
                />
              </div>

              <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
                <Toggle
                  size="sm"
                  checked={form.marketingOptIn}
                  onChange={(checked) =>
                    setForm((p) => ({ ...p, marketingOptIn: checked }))
                  }
                  label="Promotional marketing opt-in"
                  description="Customer explicitly opted in to marketing messages."
                />
              </div>
            </div>
          </div>
        </Card>

        <Card title="3. Initial Primary Address (Optional)">
          <div className="mb-4">
            <Toggle
              size="sm"
              checked={form.includeAddress}
              onChange={(checked) =>
                setForm((p) => ({ ...p, includeAddress: checked }))
              }
              label="Add an initial primary address now"
            />
          </div>

          {form.includeAddress && (
            <div className="space-y-4">
              <AddressAutocompleteInput
                countryCode={form.countryCode}
                onSelectAddress={(picked) => {
                  setForm((p) => ({
                    ...p,
                    addressLine1: picked.addressLine1 || p.addressLine1,
                    addressLine2: picked.addressLine2 || p.addressLine2,
                    city: picked.city || p.city,
                    state: picked.state || p.state,
                    postalCode: picked.postalCode || p.postalCode,
                    countryCode: picked.countryCode || p.countryCode,
                  }));
                  setErrors((p) => ({
                    ...p,
                    addressLine1: undefined,
                    city: undefined,
                    countryCode: undefined,
                  }));
                }}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <CustomSelector
                  label="Address Type"
                  isSearchable={false}
                  isClearable={false}
                  value={form.addressType}
                  onChange={(val) =>
                    setForm((p) => ({ ...p, addressType: val || 'home' }))
                  }
                  options={[
                    { value: 'home', label: 'Home' },
                    { value: 'work', label: 'Work' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
                <Input
                  label="Address Line 1"
                  required
                  maxLength={200}
                  showCharCount
                  value={form.addressLine1}
                  error={errors.addressLine1}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, addressLine1: e.target.value }));
                    setErrors((p) => ({ ...p, addressLine1: undefined }));
                  }}
                />
                <Input
                  label="Address Line 2"
                  maxLength={200}
                  showCharCount
                  value={form.addressLine2}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, addressLine2: e.target.value }))
                  }
                />
                <Input
                  label="City"
                  required
                  maxLength={80}
                  showCharCount
                  value={form.city}
                  error={errors.city}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, city: e.target.value }));
                    setErrors((p) => ({ ...p, city: undefined }));
                  }}
                />
                <Input
                  label="State / Province"
                  maxLength={80}
                  showCharCount
                  value={form.state}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, state: e.target.value }))
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Postal Code"
                    maxLength={20}
                    showCharCount
                    value={form.postalCode}
                    error={errors.postalCode}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, postalCode: e.target.value }));
                      setErrors((p) => ({ ...p, postalCode: undefined }));
                    }}
                  />
                  <Input
                    label="Country (ISO-2)"
                    required
                    maxLength={2}
                    showCharCount
                    value={form.countryCode}
                    error={errors.countryCode}
                    onChange={(e) => {
                      setForm((p) => ({
                        ...p,
                        countryCode: e.target.value.toUpperCase(),
                      }));
                      setErrors((p) => ({ ...p, countryCode: undefined }));
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={() => navigate('/customers')}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            icon={form.confirmFuzzyDuplicate ? Check : UserPlus}
            loading={create.isPending}
          >
            Create Customer Profile
          </Button>
        </div>
      </form>
    </div>
  );
}
