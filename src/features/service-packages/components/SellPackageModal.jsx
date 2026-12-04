import { useEffect, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { Modal } from '../../../components/shared/Modal';
import { Button } from '../../../components/shared/Button';
import { Input } from '../../../components/shared/Input';
import { CustomSelector } from '../../../components/shared/CustomSelector';
import { DatePicker } from '../../../components/shared/DatePicker';
import { Spinner } from '../../../components/shared/Spinner';
import { EmptyState } from '../../../components/shared/EmptyState';
import { useBranch } from '../../branch/context/BranchContext';
import { servicePackagesApi } from '../api/servicePackagesApi';
import { useSellPackage } from '../hooks/useServicePackages';
import {
  formatCurrency,
  generateClientIdempotencyKey,
  MAX_PACKAGE_PRICE,
  sanitizeDecimalInput,
  validateDecimalAmount,
} from '../utils/packageValidation';

function SellPackageForm({ onClose, pkg, onSold }) {
  const { currentBranch } = useBranch();
  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [branches, setBranches] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [branchId, setBranchId] = useState(() => currentBranch?.id || '');
  const [pricePaidAmount, setPricePaidAmount] = useState(() =>
    String(pkg.packagePriceAmount ?? '0'),
  );
  const [priceError, setPriceError] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [idempotencyKey] = useState(() => generateClientIdempotencyKey('sale'));

  const sellMutation = useSellPackage();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [branchList, branchMatrix] = await Promise.all([
          servicePackagesApi.lookupBranches(),
          servicePackagesApi.getBranchAvailability(pkg.id),
        ]);
        if (cancelled) return;
        const availableSet = new Set(
          (branchMatrix?.branches || [])
            .filter((b) => b.isAvailable)
            .map((b) => b.branchId),
        );
        const filteredBranches = (Array.isArray(branchList) ? branchList : []).filter(
          (b) => availableSet.size === 0 || availableSet.has(b.id),
        );
        setBranches(filteredBranches);
        const preferred =
          currentBranch?.id && filteredBranches.some((b) => b.id === currentBranch.id)
            ? currentBranch.id
            : filteredBranches[0]?.id || '';
        setBranchId(preferred);
      } catch {
        // Rendered via empty selector state
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pkg.id, currentBranch?.id]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (active) setLoadingCustomers(true);
      try {
        const list = await servicePackagesApi.lookupCustomers(customerSearch);
        if (active) {
          setCustomers(Array.isArray(list) ? list : []);
        }
      } catch {
        if (active) setCustomers([]);
      } finally {
        if (active) setLoadingCustomers(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerId || !branchId) return;
    const rawPaid = pricePaidAmount === '' ? String(pkg.packagePriceAmount ?? '0') : pricePaidAmount;
    const validationErr = validateDecimalAmount(rawPaid, {
      required: true,
      min: 0,
      max: MAX_PACKAGE_PRICE,
      label: 'Price paid amount',
    });
    if (validationErr) {
      setPriceError(validationErr);
      return;
    }
    const paid = Number(rawPaid);

    const res = await sellMutation.mutateAsync({
      packageId: pkg.id,
      payload: {
        customerId,
        branchId,
        pricePaidAmount: paid,
        purchaseDate,
        idempotencyKey,
      },
    });
    if (onSold) onSold(res);
    onClose();
  };

  const branchOptions = branches.map((b) => ({
    value: b.id,
    label: b.name,
  }));

  const footer = (
    <div className="flex items-center justify-end gap-3 w-full">
      <Button type="button" variant="secondary" onClick={onClose} disabled={sellMutation.isPending}>
        Cancel
      </Button>
      <Button
        type="submit"
        form="sell-package-form"
        variant="primary"
        loading={sellMutation.isPending}
        disabled={!customerId || !branchId}
      >
        Confirm Package Sale
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Sell Package: ${pkg.name}`}
      size="medium"
      footer={footer}
    >
      <form id="sell-package-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-[var(--bg-app)] border border-[var(--border-color)] flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">Catalog Selling Price</span>
          <strong className="text-sm font-bold text-primary-500">
            {formatCurrency(pkg.packagePriceAmount)}
          </strong>
        </div>

        <div className="space-y-2">
          <Input
            label="Select Customer"
            required
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder="Search customer by name, phone, or email..."
            icon={Search}
          />

          <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] divide-y divide-[var(--border-color)]">
            {loadingCustomers ? (
              <div className="flex items-center justify-center gap-2 py-5 text-xs text-[var(--text-muted)]">
                <Spinner size="small" />
                <span>Searching customers...</span>
              </div>
            ) : customers.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="No matching customers"
                  description="Try adjusting your name, phone, or email search."
                  className="p-4"
                />
              </div>
            ) : (
              customers.map((c) => {
                const selected = customerId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCustomerId(c.id)}
                    className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                      selected
                        ? 'bg-primary-500/15 text-primary-500 font-semibold'
                        : 'hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{c.fullName}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {c.phoneNumber || c.email || 'No contact on file'}
                      </p>
                    </div>
                    {selected && <CheckCircle2 className="h-4 w-4 text-primary-500 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CustomSelector
            label="Selling Branch"
            required
            options={branchOptions}
            value={branchId}
            onChange={(val) => setBranchId(val)}
            placeholder="Select selling branch"
            isClearable={false}
          />

          <DatePicker
            label="Purchase Date"
            required
            value={purchaseDate}
            onChange={(val) => setPurchaseDate(val)}
          />
        </div>

        <Input
          label="Price Paid Amount (₹)"
          type="text"
          inputMode="decimal"
          maxLength={11}
          showCharCount
          required
          value={pricePaidAmount}
          onChange={(e) => {
            const val = sanitizeDecimalInput(e.target.value);
            setPricePaidAmount(val);
            setPriceError(
              val
                ? validateDecimalAmount(val, {
                    required: true,
                    min: 0,
                    max: MAX_PACKAGE_PRICE,
                    label: 'Price paid amount',
                  })
                : '',
            );
          }}
          error={priceError}
          helperText="Enter 0 for complimentary packages. Freezes immutable price & service snapshots."
        />
      </form>
    </Modal>
  );
}

export function SellPackageModal({ isOpen, onClose, pkg, onSold }) {
  if (!isOpen || !pkg) return null;
  return <SellPackageForm key={pkg.id} pkg={pkg} onClose={onClose} onSold={onSold} />;
}
