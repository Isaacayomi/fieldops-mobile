import type {
  Asset,
  Customer,
  Site,
  Technician,
  WorkOrder,
} from '../../features/work-orders/model';
import type { ChecklistDefinition } from '../../features/checklists/model';
// Fixed clock makes fixture ordering reproducible. All names and records are fictional.
export const fixtureClock = '2026-10-11T08:00:00+01:00';
export const fixtureOrganization = {
  id: 'org-delta',
  name: 'Delta Plant Services',
  timezone: 'Africa/Lagos',
} as const;
const audit = {
  organizationId: fixtureOrganization.id,
  createdAt: '2026-10-09T09:00:00+01:00',
  updatedAt: fixtureClock,
};
export const technicians: readonly Technician[] = [
  {
    ...audit,
    organizationId: 'org-coast',
    id: 'tech-amina-coast',
    name: 'Amina Bello',
    role: 'technician',
  },
  { ...audit, id: 'tech-amina', name: 'Amina Bello', role: 'technician' },
  { ...audit, id: 'tech-chidi', name: 'Chidi Okafor', role: 'technician' },
];
export const customers: readonly Customer[] = [
  { ...audit, id: 'customer-meridian', name: 'Meridian Cold Storage' },
  { ...audit, id: 'customer-harbour', name: 'Harbour Packaging' },
];
export const sites: readonly Site[] = [
  {
    ...audit,
    id: 'site-north',
    customerId: 'customer-meridian',
    name: 'North depot',
    address: '18 Depot Road, Ikeja, Lagos',
    latitude: 6.6018,
    longitude: 3.3515,
  },
  {
    ...audit,
    id: 'site-east',
    customerId: 'customer-harbour',
    name: 'East packaging plant',
    address: '42 Industrial Avenue, Ilupeju, Lagos',
    latitude: 6.4474,
    longitude: 3.3642,
  },
];
export const assets: readonly Asset[] = [
  {
    ...audit,
    id: 'asset-pump',
    siteId: 'site-north',
    name: 'Chilled-water circulation pump',
    reference: 'P-07',
  },
  {
    ...audit,
    id: 'asset-panel',
    siteId: 'site-north',
    name: 'Refrigeration control panel',
    reference: 'CP-02',
  },
  {
    ...audit,
    id: 'asset-compressor',
    siteId: 'site-east',
    name: 'Line 2 air compressor',
    reference: 'AC-02',
  },
];
// Sample-only requirements; these are not organization-wide completion policy.
export const checklistDefinitions: readonly ChecklistDefinition[] = [
  {
    ...audit,
    id: 'check-pump-v1',
    organizationId: audit.organizationId,
    version: 1,
    title: 'Pump inspection',
    items: [
      {
        id: 'pump-leak',
        type: 'yesNo',
        label: 'Is visible leakage present?',
        required: true,
      },
      {
        id: 'pump-pressure',
        type: 'numeric',
        label: 'Outlet pressure',
        unit: 'bar',
        required: true,
      },
      {
        id: 'pump-observation',
        type: 'text',
        label: 'Inspection observations',
        instructions: 'Describe observed condition and work carried out.',
        required: false,
      },
    ],
  },
  {
    ...audit,
    id: 'check-panel-v1',
    organizationId: audit.organizationId,
    version: 1,
    title: 'Control panel inspection',
    items: [
      {
        id: 'panel-damage',
        type: 'yesNo',
        label: 'Is visible enclosure damage present?',
        required: true,
      },
      {
        id: 'panel-observation',
        type: 'text',
        label: 'Inspection observations',
        required: false,
      },
    ],
  },
  {
    ...audit,
    id: 'check-compressor-v1',
    organizationId: audit.organizationId,
    version: 1,
    title: 'Compressor service record',
    items: [
      {
        id: 'compressor-hours',
        type: 'numeric',
        label: 'Operating hours reading',
        unit: 'h',
        required: true,
      },
      {
        id: 'compressor-work',
        type: 'text',
        label: 'Work carried out',
        required: true,
      },
    ],
  },
];
export const workOrders: readonly WorkOrder[] = [
  {
    ...audit,
    id: 'wo-1048',
    reference: 'WO-1048',
    title: 'Inspect circulation pump leakage',
    instructions:
      'Inspect pump P-07 and record the observed condition and outlet pressure.',
    siteId: 'site-north',
    assetId: 'asset-pump',
    assignedTechnicianId: 'tech-amina',
    checklistDefinitionId: 'check-pump-v1',
    status: 'Assigned',
    dueAt: '2026-10-11T10:30:00+01:00',
  },
  {
    ...audit,
    id: 'wo-1049',
    reference: 'WO-1049',
    title: 'Inspect refrigeration control panel',
    instructions:
      'Inspect enclosure CP-02 and record visible damage or other observations.',
    siteId: 'site-north',
    assetId: 'asset-panel',
    assignedTechnicianId: 'tech-amina',
    checklistDefinitionId: 'check-panel-v1',
    status: 'Accepted',
    dueAt: '2026-10-11T14:00:00+01:00',
  },
  {
    ...audit,
    id: 'wo-1050',
    reference: 'WO-1050',
    title: 'Record compressor service findings',
    instructions:
      'Record the operating hours and work carried out on compressor AC-02.',
    siteId: 'site-east',
    assetId: 'asset-compressor',
    assignedTechnicianId: 'tech-chidi',
    checklistDefinitionId: 'check-compressor-v1',
    status: 'On site',
    dueAt: '2026-10-11T12:00:00+01:00',
  },
  {
    ...audit,
    id: 'wo-1051',
    reference: 'WO-1051',
    title: 'Follow-up pump condition inspection',
    instructions: 'Record pump condition at the follow-up visit.',
    siteId: 'site-north',
    assetId: 'asset-pump',
    assignedTechnicianId: 'tech-amina',
    checklistDefinitionId: 'check-pump-v1',
    status: 'Assigned',
    dueAt: '2026-10-12T11:00:00+01:00',
  },
  {
    ...audit,
    id: 'wo-1052',
    reference: 'WO-1052',
    title: 'Document panel enclosure condition',
    instructions:
      'Record the current enclosure condition for the maintenance record.',
    siteId: 'site-north',
    assetId: 'asset-panel',
    assignedTechnicianId: 'tech-amina',
    checklistDefinitionId: 'check-panel-v1',
    status: 'Assigned',
    dueAt: null,
  },
];
