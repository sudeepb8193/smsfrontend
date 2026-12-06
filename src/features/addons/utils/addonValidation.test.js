import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  formatDurationMinutes,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  slugifyAddonName,
  validateAddonCommission,
  validateAddonDuration,
  validateAddonPrice,
} from './addonValidation.js';

test('slugifyAddonName produces URL-safe lowercase slugs', () => {
  assert.equal(slugifyAddonName('Scalp Massage (Express)!'), 'scalp-massage-express');
  assert.equal(slugifyAddonName('  Crème Hair Mask  '), 'creme-hair-mask');
});

test('validateAddonPrice accepts 0.00 and valid decimals, rejects negative or >2 decimals', () => {
  assert.equal(validateAddonPrice('0'), '');
  assert.equal(validateAddonPrice('0.00'), '');
  assert.equal(validateAddonPrice('150.50'), '');
  assert.notEqual(validateAddonPrice(''), '');
  assert.notEqual(validateAddonPrice('-10'), '');
  assert.notEqual(validateAddonPrice('10.123'), '');
});

test('validateAddonDuration enforces mandatory positive whole minutes', () => {
  assert.equal(validateAddonDuration('15', true), '');
  assert.notEqual(validateAddonDuration('', true), '');
  assert.notEqual(validateAddonDuration('0', true), '');
  assert.notEqual(validateAddonDuration('15.5', true), '');
  assert.notEqual(validateAddonDuration('2000', true), '');
  assert.equal(validateAddonDuration('', false), '');
});

test('validateAddonCommission enforces percentage bounds, fixed non-negative, and date ordering', () => {
  assert.equal(
    validateAddonCommission({
      isCommissionEligible: true,
      commissionType: 'percentage',
      commissionValue: '15',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
    }),
    '',
  );
  assert.notEqual(
    validateAddonCommission({
      isCommissionEligible: true,
      commissionType: 'percentage',
      commissionValue: '105',
      effectiveFrom: '2026-01-01',
      effectiveTo: '',
    }),
    '',
  );
  assert.notEqual(
    validateAddonCommission({
      isCommissionEligible: true,
      commissionType: 'fixed',
      commissionValue: '50',
      effectiveFrom: '2026-06-10',
      effectiveTo: '2026-06-01',
    }),
    '',
  );
  assert.equal(
    validateAddonCommission({
      isCommissionEligible: false,
      commissionType: 'percentage',
      commissionValue: '200',
      effectiveFrom: '2026-01-01',
      effectiveTo: '',
    }),
    '',
  );
});

test('sanitizers and formatters work cleanly', () => {
  assert.equal(sanitizeIntegerInput('15abc'), '15');
  assert.equal(sanitizeDecimalInput('150.789'), '150.78');
  assert.equal(formatDurationMinutes(75), '1 hr 15 min');
  assert.equal(formatDurationMinutes(0), '—');
  assert.ok(formatCurrency(150).includes('150.00'));
});
