export const MAX_PACKAGE_PRICE = 99999999.99;
export const MAX_VALIDITY_DAYS = 3650;
export const MAX_SESSION_QUANTITY = 1000;
export const MAX_REDEEM_QUANTITY = 100;

const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;

/**
 * Strips all non-digit characters for integer-only text inputs.
 */
export const sanitizeIntegerInput = (value) => String(value ?? '').replace(/[^0-9]/g, '');

/**
 * Strips non-numeric characters and keeps at most one decimal point with 2 decimals.
 */
export const sanitizeDecimalInput = (value) => {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
};

/**
 * Validates a non-negative or positive monetary decimal string.
 */
export const validateDecimalAmount = (
  raw,
  { required = true, min = 0.01, max = MAX_PACKAGE_PRICE, label = 'Amount' } = {},
) => {
  const str = String(raw ?? '').trim();
  if (!str) return required ? `${label} is required` : '';
  if (!DECIMAL_2_REGEX.test(str)) {
    return `${label} must be a valid number with up to 2 decimal places`;
  }
  const num = Number(str);
  if (!Number.isFinite(num)) return `${label} must be a valid number`;
  if (num < min) {
    return min === 0 ? `${label} cannot be negative` : `${label} must be at least ${min}`;
  }
  if (num > max) {
    return `${label} cannot exceed ${formatCurrency(max)}`;
  }
  return '';
};

/**
 * Validates a whole-number integer string within [min, max].
 */
export const validatePositiveInt = (
  raw,
  { required = true, min = 1, max = MAX_VALIDITY_DAYS, label = 'Value' } = {},
) => {
  const str = String(raw ?? '').trim();
  if (!str) return required ? `${label} is required` : '';
  if (!/^\d+$/.test(str)) {
    return `${label} must contain whole numbers only`;
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < min) {
    return `${label} must be at least ${min}`;
  }
  if (num > max) {
    return `${label} cannot exceed ${max}`;
  }
  return '';
};

export const formatCurrency = (amount, currency = 'INR') => {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0.00';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `₹${num.toFixed(2)}`;
  }
};

export const formatDurationMinutes = (mins) => {
  const total = Number(mins ?? 0);
  if (total <= 0) return '0 mins';
  const hrs = Math.floor(total / 60);
  const rem = total % 60;
  if (hrs === 0) return `${rem} mins`;
  if (rem === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr ${rem} min`;
};

export const generateClientIdempotencyKey = (prefix = 'm12') => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const computeDraftPackageMetrics = ({
  items = [],
  servicesMap = new Map(),
  packagePriceAmount = 0,
  usageLimitType = 'fixed_count',
}) => {
  let catalogPaise = 0;
  let totalDuration = 0;
  let totalSessions = 0;

  for (const item of items) {
    const svc = servicesMap.get(item.serviceId);
    if (!svc) continue;
    const pricePaise = Math.round(Number(svc.basePriceAmount ?? 0) * 100);
    const qty =
      usageLimitType === 'fixed_count' ? Math.max(1, Number(item.quantityIncluded || 1)) : 1;
    catalogPaise += pricePaise * qty;
    totalDuration += Number(svc.baseDurationMinutes ?? 0) * qty;
    if (usageLimitType === 'fixed_count') {
      totalSessions += qty;
    }
  }

  const pkgPaise = Math.round(Number(packagePriceAmount || 0) * 100);
  const savingsPaise = catalogPaise - pkgPaise;
  const savingsPercentage =
    catalogPaise > 0 ? Number(((savingsPaise * 100) / catalogPaise).toFixed(1)) : 0;

  return {
    catalogValueAmount: Number((catalogPaise / 100).toFixed(2)),
    packagePriceAmount: Number((pkgPaise / 100).toFixed(2)),
    savingsAmount: Number((savingsPaise / 100).toFixed(2)),
    savingsPercentage,
    isCatalogLowerThanPackagePrice: catalogPaise > 0 && pkgPaise > catalogPaise,
    estimatedTotalDurationMinutes: totalDuration,
    totalSessionsIncluded: usageLimitType === 'fixed_count' ? totalSessions : null,
  };
};

export const getPurchaseStatusMeta = (status) => {
  switch (status) {
    case 'active':
      return {
        label: 'Active',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'fully_used':
      return {
        label: 'Fully Used',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    case 'expired':
      return {
        label: 'Expired',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    default:
      return {
        label: status || 'Unknown',
        badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      };
  }
};
