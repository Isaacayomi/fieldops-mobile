import type { RequestScope } from './TechnicianService';
import type {
  AccountPreferences,
  FieldNotification,
} from '../../features/notifications/model';
import type {
  AssetContext,
  SiteContext,
} from '../../features/facilities/model';
import type { SyncPreviewOperation } from '../../features/sync/model';
export interface MobileSupportService {
  listNotifications(scope: RequestScope): Promise<readonly FieldNotification[]>;
  setNotificationRead(
    scope: RequestScope,
    id: string,
    read: boolean,
  ): Promise<void>;
  getPreferences(scope: RequestScope): Promise<AccountPreferences>;
  savePreferences(
    scope: RequestScope,
    preferences: AccountPreferences,
  ): Promise<void>;
  getSiteContext(scope: RequestScope, id: string): Promise<SiteContext | null>;
  getAssetContext(
    scope: RequestScope,
    id: string,
  ): Promise<AssetContext | null>;
  listSyncPreview(
    scope: RequestScope,
  ): Promise<readonly SyncPreviewOperation[]>;
  simulateSync(scope: RequestScope, id: string): Promise<void>;
  resetSyncPreview(scope: RequestScope): Promise<void>;
  clear(): void;
}
