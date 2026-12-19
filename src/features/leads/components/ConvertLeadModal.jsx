import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import Button from '../../../components/shared/Button';
import Badge from '../../../components/shared/Badge';
import Toggle from '../../../components/shared/Toggle';
import Skeleton from '../../../components/shared/Skeleton';
import {
  useLeadConversionPreview,
  useLeadMutations,
} from '../hooks/useLeads';
import { LeadSourceBadge } from './LeadBadges';
import { extractLeadErrMsg } from '../utils/leadConstants';

export default function ConvertLeadModal({
  isOpen,
  onClose,
  lead,
  orgId,
  onConverted,
}) {
  const [selectedExistingId, setSelectedExistingId] = useState('');
  const [confirmFuzzy, setConfirmFuzzy] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [error, setError] = useState('');
  const [convertedResult, setConvertedResult] = useState(null);

  const previewQuery = useLeadConversionPreview(
    lead?.id,
    isOpen && Boolean(lead?.id),
    orgId,
  );
  const { convertLead } = useLeadMutations(orgId);

  const preview = previewQuery.data;
  const exactMatches = preview?.customerMatches?.exactMatches || [];
  const fuzzyWarnings = preview?.customerMatches?.fuzzyPhoneWarnings || [];
  const allMatches = [...exactMatches, ...fuzzyWarnings];

  useEffect(() => {
    if (!isOpen) return;
    setSelectedExistingId('');
    setConfirmFuzzy(false);
    setMarketingOptIn(false);
    setError('');
    setConvertedResult(null);
  }, [isOpen, lead?.id]);

  useEffect(() => {
    if (exactMatches.length > 0 && !selectedExistingId) {
      setSelectedExistingId(exactMatches[0].id);
    }
  }, [exactMatches, selectedExistingId]);

  const handleConfirm = async () => {
    setError('');
    if (
      fuzzyWarnings.length > 0 &&
      !selectedExistingId &&
      !confirmFuzzy
    ) {
      setError(
        'A customer with a similar phone number exists. Link to them or confirm creating a new customer.',
      );
      return;
    }

    try {
      const res = await convertLead.mutateAsync({
        id: lead.id,
        payload: {
          linkExistingCustomerId: selectedExistingId || undefined,
          confirmFuzzyDuplicate: confirmFuzzy,
          marketingOptIn: selectedExistingId ? undefined : marketingOptIn,
        },
      });
      setConvertedResult(res);
      onConverted?.(res);
    } catch (err) {
      setError(extractLeadErrMsg(err, 'Failed to convert lead'));
    }
  };

  const alreadyCustomer =
    convertedResult?.customer ||
    (preview?.alreadyConverted ? preview?.convertedCustomer : null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Convert Lead to Customer"
      size="medium"
      footer={
        alreadyCustomer ? (
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Link to={`/customers/${alreadyCustomer.id}`} onClick={onClose}>
              <Button variant="primary" icon={ExternalLink}>
                Open Customer Profile
              </Button>
            </Link>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={convertLead.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="success"
              icon={selectedExistingId ? UserCheck : UserPlus}
              loading={convertLead.isPending}
              disabled={previewQuery.isLoading}
              onClick={handleConfirm}
            >
              {selectedExistingId
                ? 'Link to Existing Customer'
                : 'Confirm & Create Customer'}
            </Button>
          </div>
        )
      }
    >
      {previewQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : alreadyCustomer ? (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-500 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              {convertedResult?.linkedExisting
                ? 'Lead Linked to Existing Customer'
                : 'Lead Successfully Converted to Customer'}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs space-y-1">
            <p className="font-bold text-sm text-[var(--text-primary)]">
              {alreadyCustomer.fullName}{' '}
              <Badge variant="success" size="small">
                {alreadyCustomer.customerCode}
              </Badge>
            </p>
            <p className="text-[var(--text-muted)]">
              {[
                alreadyCustomer.phoneNumber
                  ? `${alreadyCustomer.phoneCountryCode || ''} ${alreadyCustomer.phoneNumber}`
                  : null,
                alreadyCustomer.email,
              ]
                .filter(Boolean)
                .join(' • ')}
            </p>
          </div>
          {convertedResult?.ingestedFollowUpsCount > 0 && (
            <p className="text-xs text-[var(--text-muted)]">
              {convertedResult.ingestedFollowUpsCount} historical lead follow-up
              activity record(s) have been carried into the customer timeline.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium"
            >
              {error}
            </div>
          )}

          <div className="p-4 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Customer Profile Details
              </p>
              <LeadSourceBadge
                source={preview?.lead?.leadSource}
                sourceDetail={preview?.lead?.sourceDetail}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[var(--text-muted)]">Full Name: </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {preview?.lead?.fullName || lead?.fullName}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Branch: </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {preview?.lead?.branch?.name || 'Organization-wide'}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Phone: </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {preview?.lead?.phoneNumber
                    ? `${preview.lead.phoneCountryCode || ''} ${preview.lead.phoneNumber}`
                    : 'Not provided'}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Email: </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {preview?.lead?.email || 'Not provided'}
                </span>
              </div>
            </div>
          </div>

          {allMatches.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-amber-600 dark:text-amber-400">
                    Existing Customer Match Detected
                  </p>
                  <p className="text-[var(--text-muted)] mt-0.5">
                    Select an existing customer below to safely link this lead
                    without creating a duplicate profile.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {allMatches.map((c) => (
                  <label
                    key={c.id}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition ${
                      selectedExistingId === c.id
                        ? 'bg-primary-500/10 border-primary-500'
                        : 'bg-[var(--bg-card)] border-[var(--border-color)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="linkCustomer"
                        checked={selectedExistingId === c.id}
                        onChange={() => setSelectedExistingId(c.id)}
                        className="text-primary-500 focus:ring-primary-500"
                      />
                      <div className="min-w-0 text-xs">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {c.fullName}{' '}
                          <Badge variant="neutral" size="small">
                            {c.customerCode}
                          </Badge>
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {[c.phoneNormalized || c.phoneNumber, c.email]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      </div>
                    </div>
                    <Badge variant="warning" size="small">
                      {c.matchReason.replace('_', ' ')}
                    </Badge>
                  </label>
                ))}

                {exactMatches.length === 0 && (
                  <label
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer text-xs ${
                      selectedExistingId === ''
                        ? 'bg-primary-500/10 border-primary-500'
                        : 'bg-[var(--bg-card)] border-[var(--border-color)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="linkCustomer"
                      checked={selectedExistingId === ''}
                      onChange={() => setSelectedExistingId('')}
                      className="text-primary-500 focus:ring-primary-500"
                    />
                    <span className="font-medium text-[var(--text-primary)]">
                      Create a new customer profile instead
                    </span>
                  </label>
                )}
              </div>

              {fuzzyWarnings.length > 0 && !selectedExistingId && (
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={confirmFuzzy}
                    onChange={(e) => {
                      setConfirmFuzzy(e.target.checked);
                      setError('');
                    }}
                    className="rounded border-[var(--border-color)] text-primary-500 focus:ring-primary-500"
                  />
                  Confirm this is a distinct new customer
                </label>
              )}
            </div>
          )}

          {!selectedExistingId && (
            <div className="p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Marketing Opt-in
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Only enable if the customer explicitly consented to
                  promotional updates.
                </p>
              </div>
              <Toggle
                checked={marketingOptIn}
                onChange={(val) => setMarketingOptIn(Boolean(val))}
              />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
