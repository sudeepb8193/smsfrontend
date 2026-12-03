export const MAX_PRICE_AMOUNT = 99999999.99; // Matches PostgreSQL DECIMAL(10, 2)
export const MAX_DURATION_MINUTES = 1440; // 24 hours (within SMALLINT)
export const MAX_PRODUCT_QUANTITY = 999999.99; // Matches PostgreSQL DECIMAL(8, 2)
export const MAX_RESOURCE_QUANTITY = 1000;
export const MIN_BULK_PERCENT = -99;
export const MAX_BULK_PERCENT = 1000;

/**
 * Keeps digits and at most one decimal point with up to 2 decimal places.
 */
export function sanitizeDecimalInput(value) {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

/**
 * Keeps optional leading '-', digits, and at most one decimal point with up to 2 decimal places.
 */
export function sanitizeSignedDecimalInput(value) {
  const str = String(value ?? '');
  const isNegative = str.startsWith('-');
  const unsigned = sanitizeDecimalInput(str.replace(/-/g, ''));
  return isNegative ? `-${unsigned}` : unsigned;
}

/**
 * Keeps digits 0-9 only for integer fields.
 */
export function sanitizeIntegerInput(value) {
  return String(value ?? '').replace(/[^0-9]/g, '');
}

const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;

export function validatePrice(raw, label = 'Price') {
  const str = String(raw ?? '').trim();
  if (!str) return `${label} is required`;
  if (!DECIMAL_2_REGEX.test(str)) {
    return `${label} must be a valid amount with up to 2 decimal places`;
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) {
    return `${label} must be greater than zero`;
  }
  if (num > MAX_PRICE_AMOUNT) {
    return `${label} cannot exceed ₹99,999,999.99`;
  }
  return '';
}

export function validateDuration(raw, { required = true, label = 'Duration' } = {}) {
  const str = String(raw ?? '').trim();
  if (!str) {
    return required ? `${label} is required` : '';
  }
  if (!/^\d+$/.test(str)) {
    return `${label} must be a whole number of minutes`;
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) {
    return `${label} must be greater than zero`;
  }
  if (num > MAX_DURATION_MINUTES) {
    return `${label} cannot exceed 1,440 minutes (24 hours)`;
  }
  return '';
}

export function validatePercentage(raw, { required = false, label = 'Percentage' } = {}) {
  const str = String(raw ?? '').trim();
  if (!str) {
    return required ? `${label} is required` : '';
  }
  if (!DECIMAL_2_REGEX.test(str)) {
    return `${label} must be a valid percentage (up to 2 decimal places)`;
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return `${label} must be between 0% and 100%`;
  }
  return '';
}

export function validateBulkPercentage(raw) {
  const str = String(raw ?? '').trim();
  if (!str || str === '-') return 'Percentage change is required';
  if (!/^-?\d+(\.\d{1,2})?$/.test(str)) {
    return 'Enter a valid percentage with up to 2 decimal places';
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num === 0) {
    return 'Percentage change cannot be zero';
  }
  if (num < MIN_BULK_PERCENT || num > MAX_BULK_PERCENT) {
    return `Percentage change must be between ${MIN_BULK_PERCENT}% and ${MAX_BULK_PERCENT}%`;
  }
  return '';
}

export function validateCommissionValue(raw, commissionType = 'percentage') {
  const str = String(raw ?? '').trim();
  if (!str) return 'Commission value is required';
  if (!DECIMAL_2_REGEX.test(str)) {
    return 'Commission value must be a valid number with up to 2 decimal places';
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) {
    return 'Commission value cannot be negative';
  }
  if (commissionType === 'percentage' && num > 100) {
    return 'Percentage commission cannot exceed 100%';
  }
  if (commissionType === 'fixed' && num > MAX_PRICE_AMOUNT) {
    return 'Fixed commission payout cannot exceed ₹99,999,999.99';
  }
  return '';
}

export function validateProductQuantity(raw) {
  const str = String(raw ?? '').trim();
  if (!str) return 'Quantity per service is required';
  if (!DECIMAL_2_REGEX.test(str)) {
    return 'Quantity must be a valid number with up to 2 decimal places';
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) {
    return 'Quantity must be greater than zero';
  }
  if (num > MAX_PRODUCT_QUANTITY) {
    return 'Quantity cannot exceed 999,999.99';
  }
  return '';
}

export function validateResourceQuantity(raw) {
  const str = String(raw ?? '').trim();
  if (!str) return 'Quantity required is mandatory';
  if (!/^\d+$/.test(str)) {
    return 'Quantity required must be a whole number';
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 1) {
    return 'Quantity required must be at least 1';
  }
  if (num > MAX_RESOURCE_QUANTITY) {
    return 'Quantity required cannot exceed 1,000';
  }
  return '';
}
