const readPositiveInteger = (name, raw, fallback) => {
  if (raw === undefined || raw.trim() === '') return fallback;

  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer`);
  }

  return value;
};

export const LIBRARY_POLICY = Object.freeze({
  finePerDay: readPositiveInteger('VITE_FINE_PER_DAY', import.meta.env.VITE_FINE_PER_DAY, 5000),
  maxActiveBorrows: readPositiveInteger('VITE_MAX_ACTIVE_BORROWS', import.meta.env.VITE_MAX_ACTIVE_BORROWS, 5),
  borrowDays: readPositiveInteger('VITE_BORROW_DAYS', import.meta.env.VITE_BORROW_DAYS, 14),
  renewalDays: readPositiveInteger('VITE_RENEWAL_DAYS', import.meta.env.VITE_RENEWAL_DAYS, 7),
});
