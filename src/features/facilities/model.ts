import type {
  Asset,
  Customer,
  Site,
  TenantRecord,
  WorkOrder,
} from '../work-orders/model';
export type SiteContext = {
  site: Site;
  customer: Customer | null;
  contact: { name: string; role: string; email: string } | null;
  operationalNotes: string | null;
  assets: readonly Asset[];
  workOrders: readonly WorkOrder[];
};
export type ServiceRecord = TenantRecord & {
  assetId: string;
  technicianId: string;
  servicedAt: string;
  summary: string;
};
export type AssetContext = {
  asset: Asset;
  site: Site | null;
  identification: {
    manufacturer: string;
    model: string;
    serialNumber: string;
  } | null;
  serviceHistory: readonly ServiceRecord[];
  workOrders: readonly WorkOrder[];
};
