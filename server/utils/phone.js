/**
 * Normalize Indian mobile numbers into +91XXXXXXXXXX without duplicate prefixes.
 */
export const normalizeIndianMobile = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';

  // Handle +91XXXXXXXXXX or 91XXXXXXXXXX
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  // Handle 0XXXXXXXXXX
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  // Standard 10-digit Indian mobile
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  // Fallback: take last 10 digits if >= 10
  if (digits.length > 10) {
    return `+91${digits.slice(-10)}`;
  }
  return `+91${digits}`;
};
