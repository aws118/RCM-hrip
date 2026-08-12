export interface Patient {
  id: string;
  tenantId: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string; // YYYY-MM-DD
  gender: 'M' | 'F' | 'O' | 'U';
  nationality?: string;
  language?: string;
  externalIds?: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePatientInput {
  tenantId: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'M' | 'F' | 'O' | 'U';
  nationality?: string;
  language?: string;
  externalIds?: Record<string, string>;
}
