import type { Knex } from 'knex';
import { generateId } from '@hrip/shared';
import bcryptjs from 'bcryptjs';

export async function seed(knex: Knex): Promise<void> {
  // Delete existing data (in reverse order of creation)
  await knex('claim_notes').del();
  await knex('integration_messages').del();
  await knex('audit_logs').del();
  await knex('claim_findings').del();
  await knex('charges').del();
  await knex('procedures').del();
  await knex('diagnoses').del();
  await knex('claims').del();
  await knex('rules').del();
  await knex('encounters').del();
  await knex('patients').del();
  await knex('users').del();
  await knex('tenants').del();

  // Create test tenant
  const tenantId = generateId();
  await knex('tenants').insert({
    id: tenantId,
    name: 'Demo Hospital System',
    status: 'active',
  });

  // Create test users
  const adminUserId = generateId();
  const managerUserId = generateId();
  const analystUserId = generateId();

  const adminPasswordHash = await bcryptjs.hash('admin123456', 12);
  const managerPasswordHash = await bcryptjs.hash('manager123456', 12);
  const analystPasswordHash = await bcryptjs.hash('analyst123456', 12);

  await knex('users').insert([
    {
      id: adminUserId,
      tenant_id: tenantId,
      email: 'admin@hospital.local',
      first_name: 'Admin',
      last_name: 'User',
      password_hash: adminPasswordHash,
      role: 'admin',
      status: 'active',
    },
    {
      id: managerUserId,
      tenant_id: tenantId,
      email: 'manager@hospital.local',
      first_name: 'Manager',
      last_name: 'User',
      password_hash: managerPasswordHash,
      role: 'manager',
      status: 'active',
    },
    {
      id: analystUserId,
      tenant_id: tenantId,
      email: 'analyst@hospital.local',
      first_name: 'RCM',
      last_name: 'Analyst',
      password_hash: analystPasswordHash,
      role: 'analyst',
      status: 'active',
    },
  ]);

  // Create test patients
  const patientId1 = generateId();
  const patientId2 = generateId();

  await knex('patients').insert([
    {
      id: patientId1,
      tenant_id: tenantId,
      mrn: 'MRN001',
      first_name: 'John',
      last_name: 'Doe',
      date_of_birth: '1970-01-15',
      gender: 'M',
      nationality: 'US',
      language: 'EN',
    },
    {
      id: patientId2,
      tenant_id: tenantId,
      mrn: 'MRN002',
      first_name: 'Jane',
      last_name: 'Smith',
      date_of_birth: '1985-06-20',
      gender: 'F',
      nationality: 'US',
      language: 'EN',
    },
  ]);

  // Create test encounters
  const encounterId1 = generateId();
  const encounterId2 = generateId();

  await knex('encounters').insert([
    {
      id: encounterId1,
      tenant_id: tenantId,
      patient_id: patientId1,
      encounter_number: 'ENC001',
      encounter_type: 'inpatient',
      admission_date: new Date('2026-08-01'),
      discharge_date: new Date('2026-08-05'),
      location: 'ICU',
      attending_provider_npi: '1234567890',
      status: 'discharged',
    },
    {
      id: encounterId2,
      tenant_id: tenantId,
      patient_id: patientId2,
      encounter_number: 'ENC002',
      encounter_type: 'outpatient',
      admission_date: new Date('2026-08-10'),
      location: 'Emergency Department',
      attending_provider_npi: '0987654321',
      status: 'active',
    },
  ]);

  // Create test claims
  const claimId1 = generateId();
  const claimId2 = generateId();

  await knex('claims').insert([
    {
      id: claimId1,
      tenant_id: tenantId,
      claim_id: 'CLM-2026-08-00001',
      patient_id: patientId1,
      encounter_id: encounterId1,
      payer_id: 'BCBS',
      provider_npi: '1234567890',
      bill_type: '11',
      frequency_code: '1',
      admission_date: new Date('2026-08-01'),
      discharge_date: new Date('2026-08-05'),
      validation_status: 'pending',
      workflow_status: 'INGESTED',
      source_system: 'csv',
      created_by: analystUserId,
      updated_by: analystUserId,
    },
    {
      id: claimId2,
      tenant_id: tenantId,
      claim_id: 'CLM-2026-08-00002',
      patient_id: patientId2,
      encounter_id: encounterId2,
      payer_id: 'AETNA',
      provider_npi: '0987654321',
      bill_type: '13',
      frequency_code: '1',
      admission_date: new Date('2026-08-10'),
      validation_status: 'passed',
      workflow_status: 'REVIEW_REQUIRED',
      source_system: 'json',
      created_by: analystUserId,
      updated_by: analystUserId,
    },
  ]);

  // Create test diagnoses
  await knex('diagnoses').insert([
    {
      id: generateId(),
      claim_id: claimId1,
      code: 'I10',
      code_system: 'ICD-10-CM',
      description: 'Essential hypertension',
      diagnosis_type: 'primary',
      sequence_number: 1,
      present_on_admission: 'Y',
    },
    {
      id: generateId(),
      claim_id: claimId1,
      code: 'E11',
      code_system: 'ICD-10-CM',
      description: 'Type 2 diabetes mellitus',
      diagnosis_type: 'secondary',
      sequence_number: 2,
      present_on_admission: 'Y',
    },
    {
      id: generateId(),
      claim_id: claimId2,
      code: 'R07.9',
      code_system: 'ICD-10-CM',
      description: 'Chest pain, unspecified',
      diagnosis_type: 'primary',
      sequence_number: 1,
      present_on_admission: 'N',
    },
  ]);

  // Create test procedures
  const procedureId1 = generateId();
  const procedureId2 = generateId();

  await knex('procedures').insert([
    {
      id: procedureId1,
      claim_id: claimId1,
      code: '99285',
      code_system: 'CPT',
      description: 'Emergency department visit',
      service_date: new Date('2026-08-01'),
      provider_npi: '1234567890',
      units: 1.0,
      modifiers: ['25'],
    },
    {
      id: procedureId2,
      claim_id: claimId2,
      code: '93000',
      code_system: 'CPT',
      description: 'Electrocardiogram',
      service_date: new Date('2026-08-10'),
      provider_npi: '0987654321',
      units: 1.0,
      modifiers: [],
    },
  ]);

  // Create test charges
  await knex('charges').insert([
    {
      id: generateId(),
      claim_id: claimId1,
      procedure_id: procedureId1,
      charge_code: 'CH001',
      description: 'Emergency evaluation and management',
      amount: 2500000, // $25,000 in cents
      units: 1.0,
      rate: 2500000,
      service_date: new Date('2026-08-01'),
      sequence_number: 1,
    },
    {
      id: generateId(),
      claim_id: claimId2,
      procedure_id: procedureId2,
      charge_code: 'CH002',
      description: 'EKG service',
      amount: 15000, // $150 in cents
      units: 1.0,
      rate: 15000,
      service_date: new Date('2026-08-10'),
      sequence_number: 1,
    },
  ]);

  console.log('Seed data created successfully');
}
