export interface Encounter {
  id: string;
  tenantId: string;
  patientId: string;
  mrn: string;
  encounterNumber: string;
  encounterType: 'inpatient' | 'outpatient' | 'emergency' | 'other';
  admissionDate: string; // ISO 8601
  dischargeDate?: string;
  location: string;
  attendingProviderNPI: string;
  status: 'active' | 'discharged' | 'cancelled';
  externalIds?: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEncounterInput {
  tenantId: string;
  patientId: string;
  mrn: string;
  encounterNumber: string;
  encounterType: 'inpatient' | 'outpatient' | 'emergency' | 'other';
  admissionDate: string;
  dischargeDate?: string;
  location: string;
  attendingProviderNPI: string;
  externalIds?: Record<string, string>;
}
