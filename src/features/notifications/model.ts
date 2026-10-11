import type { TenantRecord } from '../work-orders/model';
export type NotificationFilter = 'all' | 'unread';
export type FieldNotification = TenantRecord & {
  technicianId: string;
  workOrderId: string;
  title: string;
  message: string;
  read: boolean;
};
export type AccountPreferences = { notificationFilter: NotificationFilter };
