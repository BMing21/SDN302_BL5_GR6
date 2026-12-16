const readPositiveInteger = (name, fallback) => {
    const raw = process.env[name];
    if (raw === undefined || raw.trim() === '') return fallback;

    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 1) {
        throw new Error(`${name} must be a positive integer`);
    }

    return value;
};

module.exports = Object.freeze({
    finePerDay: readPositiveInteger('FINE_PER_DAY', 5000),
    maxActiveBorrows: readPositiveInteger('MAX_ACTIVE_BORROWS', 5),
    borrowDays: readPositiveInteger('BORROW_DAYS', 14),
    renewalDays: readPositiveInteger('RENEWAL_DAYS', 7),
});
