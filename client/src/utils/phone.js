/**
 * Normalize Indian mobile numbers into +91XXXXXXXXXX without duplicate prefixes.
 */
export const normalizeIndianMobile = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';

  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length > 10) {
    return `+91${digits.slice(-10)}`;
  }
  return `+91${digits}`;
};
