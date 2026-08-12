import { ulid } from 'ulid';

export function generateId(): string {
  return ulid();
}

export function generateClaimId(tenantId: string, sequence: number): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `CLM-${year}-${month}-${String(sequence).padStart(5, '0')}`;
}

export function maskPHI(value: string, showChars = 4): string {
  if (!value || value.length <= showChars) return value;
  return value.slice(-showChars).padStart(value.length, '*');
}

export function maskMRN(mrn: string): string {
  return maskPHI(mrn, 2);
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const maskedLocal = local[0] + '*'.repeat(local.length - 2) + local[local.length - 1];
  return `${maskedLocal}@${domain}`;
}

export function isValidICD10(code: string): boolean {
  // Simple validation: ICD-10 codes are alphanumeric with optional decimals
  // Format: Letter followed by digits, optional decimal and up to 2 more chars
  const icd10Regex = /^[A-TV-Z]\d{1,2}\.?[A-Z0-9]{0,4}$/i;
  return icd10Regex.test(code);
}

export function isValidCPT(code: string): boolean {
  // CPT codes are 5 digits, optionally starting with C
  const cptRegex = /^C?\d{4}[A-Z]?$/i;
  return cptRegex.test(code);
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function capitalizeWords(str: string): string {
  return str
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function parseDate(dateStr: string): Date | null {
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
}
