import type {
  FieldNotification,
  AccountPreferences,
} from '../../features/notifications/model';
import type { ServiceRecord } from '../../features/facilities/model';
import type { SyncPreviewOperation } from '../../features/sync/model';
import { fixtureClock } from './fixtures';
const audit = {
  organizationId: 'org-delta',
  createdAt: fixtureClock,
  updatedAt: fixtureClock,
};
export const defaultPreferences: AccountPreferences = {
  notificationFilter: 'all',
};
export const notifications: readonly FieldNotification[] = [
  {
    ...audit,
    id: 'notification-1048',
    technicianId: 'tech-amina',
    workOrderId: 'wo-1048',
    title: 'Pump inspection assigned',
    message: 'Inspect P-07 at North depot. Due today at 10:30.',
    read: false,
  },
  {
    ...audit,
    id: 'notification-1051',
    technicianId: 'tech-amina',
    workOrderId: 'wo-1051',
    title: 'Follow-up visit assigned',
    message: 'The follow-up pump visit is due 12 October at 11:00.',
    read: false,
    createdAt: '2026-10-10T16:00:00+01:00',
  },
  {
    ...audit,
    id: 'notification-1049',
    technicianId: 'tech-amina',
    workOrderId: 'wo-1049',
    title: 'Control panel assignment accepted',
    message:
      'WO-1049 is accepted. Review its inspection instructions before your visit.',
    read: true,
    createdAt: '2026-10-10T14:00:00+01:00',
  },
];
export const siteInformation: Readonly<
  Record<
    string,
    {
      contact: { name: string; role: string; email: string };
      operationalNotes: string;
    }
  >
> = {
  'site-north': {
    contact: {
      name: 'Tunde Adeyemi',
      role: 'Facilities coordinator',
      email: 'tunde@meridian.example',
    },
    operationalNotes:
      'Report to the depot reception. The circulation pump and refrigeration panel are in the plant room; ask the facilities coordinator for access.',
  },
  'site-east': {
    contact: {
      name: 'Ngozi Eze',
      role: 'Maintenance coordinator',
      email: 'ngozi@harbour.example',
    },
    operationalNotes:
      'Line 2 equipment is reached through the maintenance entrance. Confirm access with the site coordinator.',
  },
};
export const assetIdentification: Readonly<
  Record<string, { manufacturer: string; model: string; serialNumber: string }>
> = {
  'asset-pump': {
    manufacturer: 'Meridian Industrial (fictional)',
    model: 'CW-40',
    serialNumber: 'MI-CW40-2024-007',
  },
  'asset-panel': {
    manufacturer: 'Delta Controls (fictional)',
    model: 'RC-200',
    serialNumber: 'DC-RC200-2023-002',
  },
  'asset-compressor': {
    manufacturer: 'Harbour Air (fictional)',
    model: 'HA-22',
    serialNumber: 'HA22-2022-002',
  },
};
export const serviceHistory: readonly ServiceRecord[] = [
  {
    ...audit,
    id: 'service-pump-sept',
    assetId: 'asset-pump',
    technicianId: 'tech-amina',
    servicedAt: '2026-09-18T11:00:00+01:00',
    summary:
      'Inspected circulation pump housing and recorded operating condition. No parts replaced.',
  },
  {
    ...audit,
    id: 'service-panel-sept',
    assetId: 'asset-panel',
    technicianId: 'tech-amina',
    servicedAt: '2026-09-21T10:00:00+01:00',
    summary:
      'Documented control panel enclosure condition and checked identification labels.',
  },
];
export const syncPreview: readonly SyncPreviewOperation[] = [
  {
    ...audit,
    id: 'preview-note',
    technicianId: 'tech-amina',
    workOrderId: 'wo-1048',
    label: 'Sample note operation',
    status: 'pending',
    error: null,
  },
  {
    ...audit,
    id: 'preview-photo',
    technicianId: 'tech-amina',
    workOrderId: 'wo-1049',
    label: 'Sample photo operation',
    status: 'failed',
    error: 'Simulated upload interruption. No photo was uploaded.',
  },
];
