export type BackendMembershipRole =
  | 'OWNER'
  | 'MANAGER'
  | 'DISPATCHER'
  | 'TECHNICIAN';

export type BackendWorkOrderPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type BackendWorkOrderStatus =
  | 'DRAFT'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'EN_ROUTE'
  | 'ON_SITE'
  | 'WORK_COMPLETED'
  | 'CUSTOMER_CONFIRMED'
  | 'CLOSED'
  | 'CANCELLED';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface BackendUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface BackendMembershipSummary {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: BackendMembershipRole;
}

export interface BackendSite {
  id: string;
  organizationId: string;
  customerId: string;
  name: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  stateOrProvince: string;
  postalCode: string;
  accessNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendAsset {
  id: string;
  organizationId: string;
  siteId: string;
  name: string;
  assetTag: string | null;
  modelNumber: string | null;
  serialNumber: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendAssignment {
  id: string;
  workOrderId: string;
  technicianId: string;
  assignedById: string;
  assignedAt: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REASSIGNED';
}

export interface BackendChecklistResponse {
  id: string;
  workOrderId: string;
  itemKey: string;
  itemPrompt: string;
  responseType: 'YES_NO' | 'TEXT' | 'NUMBER';
  boolValue: boolean | null;
  textValue: string | null;
  numValue: number | null;
  submittedAt: string;
}

export interface BackendEvidence {
  id: string;
  workOrderId: string;
  stage: 'BEFORE' | 'AFTER';
  storageUrl: string;
  caption: string | null;
  capturedAt: string;
}

export interface BackendSignature {
  id: string;
  workOrderId: string;
  signerName: string;
  signerTitle: string | null;
  signatureImageUrl: string;
  signedAt: string;
}

export interface BackendCustomer {
  id: string;
  organizationId: string;
  name: string;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendAuditEvent {
  id: string;
  organizationId: string;
  workOrderId: string;
  actorId: string;
  eventType: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface BackendBlocker {
  isBlocked: boolean;
  category: string;
  notes: string;
  blockedAt: string;
  blockedById: string;
}

export interface BackendWorkOrder {
  id: string;
  organizationId: string;
  referenceNumber: string;
  title: string;
  instructions: string | null;
  priority: BackendWorkOrderPriority;
  status: BackendWorkOrderStatus;
  dueDate: string | null;
  siteId: string;
  assetId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignments?: BackendAssignment[];
  checklistResponses?: BackendChecklistResponse[];
  evidence?: BackendEvidence[];
  signature?: BackendSignature | null;
  blocker?: BackendBlocker | null;
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode: number,
    code = 'API_ERROR',
    details?: unknown,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export interface TokenStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const memoryFallbackStore = new Map<string, string>();

export const defaultTokenStorage: TokenStorageAdapter = {
  async getItem(key) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const AsyncStorage =
        require('@react-native-async-storage/async-storage')?.default;
      if (AsyncStorage?.getItem) {
        return await AsyncStorage.getItem(key);
      }
    } catch {
      // Fallback to in-memory store in Node test environments
    }
    return memoryFallbackStore.get(key) ?? null;
  },
  async setItem(key, value) {
    memoryFallbackStore.set(key, value);
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const AsyncStorage =
        require('@react-native-async-storage/async-storage')?.default;
      if (AsyncStorage?.setItem) {
        await AsyncStorage.setItem(key, value);
      }
    } catch {
      // Ignore in Node test environments
    }
  },
  async removeItem(key) {
    memoryFallbackStore.delete(key);
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const AsyncStorage =
        require('@react-native-async-storage/async-storage')?.default;
      if (AsyncStorage?.removeItem) {
        await AsyncStorage.removeItem(key);
      }
    } catch {
      // Ignore in Node test environments
    }
  },
};

export function resolveMobileApiUrl(rawUrl?: string): string {
  const fallback = 'http://localhost:4000';
  let url = (rawUrl || fallback).trim().replace(/\/+$/, '');
  if (!url) url = fallback;

  try {
    if (url.includes('localhost') || url.includes('127.0.0.1')) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Constants = require('expo-constants')?.default;
      const hostUri =
        Constants?.expoConfig?.hostUri ?? Constants?.manifest?.debuggerHost;
      if (hostUri && typeof hostUri === 'string') {
        const host = hostUri.split(':')[0];
        if (host && host !== 'localhost' && host !== '127.0.0.1') {
          url = url.replace('localhost', host).replace('127.0.0.1', host);
        }
      }
    }
  } catch {
    // Keep raw URL outside Expo runtime
  }

  return url;
}

const ACCESS_TOKEN_KEY = 'fieldops_mobile_access_token';
const REFRESH_TOKEN_KEY = 'fieldops_mobile_refresh_token';
const ACTIVE_ORG_KEY = 'fieldops_mobile_active_org_id';

export interface MobileBackendClientOptions {
  baseUrl?: string;
  fetchFn?: typeof fetch;
  storage?: TokenStorageAdapter;
}

export class MobileBackendClient {
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly storage: TokenStorageAdapter;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private organizationId: string | null = null;
  private refreshInFlight: Promise<boolean> | null = null;

  constructor(options: MobileBackendClientOptions = {}) {
    this.baseUrl = resolveMobileApiUrl(
      options.baseUrl ?? process.env.EXPO_PUBLIC_API_URL,
    );
    this.fetchFn = options.fetchFn ?? ((...args) => globalThis.fetch(...args));
    this.storage = options.storage ?? defaultTokenStorage;
  }

  public async hydrate(): Promise<{
    hasTokens: boolean;
    activeOrganizationId: string | null;
  }> {
    const [access, refresh, orgId] = await Promise.all([
      this.storage.getItem(ACCESS_TOKEN_KEY),
      this.storage.getItem(REFRESH_TOKEN_KEY),
      this.storage.getItem(ACTIVE_ORG_KEY),
    ]);
    this.accessToken = access;
    this.refreshToken = refresh;
    this.organizationId = orgId;
    return {
      hasTokens: Boolean(access && refresh),
      activeOrganizationId: orgId,
    };
  }

  public async setTokens(tokens: AuthTokens): Promise<void> {
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
    await Promise.all([
      this.storage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken),
      this.storage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
  }

  public async clearTokens(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    this.organizationId = null;
    await Promise.all([
      this.storage.removeItem(ACCESS_TOKEN_KEY),
      this.storage.removeItem(REFRESH_TOKEN_KEY),
      this.storage.removeItem(ACTIVE_ORG_KEY),
    ]);
  }

  public async setOrganizationId(orgId: string | null): Promise<void> {
    this.organizationId = orgId;
    if (orgId) {
      await this.storage.setItem(ACTIVE_ORG_KEY, orgId);
    } else {
      await this.storage.removeItem(ACTIVE_ORG_KEY);
    }
  }

  private async tryRefreshTokens(): Promise<boolean> {
    if (!this.refreshToken) return false;
    if (this.refreshInFlight) return this.refreshInFlight;

    this.refreshInFlight = (async () => {
      try {
        const res = await this.fetchFn(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ refreshToken: this.refreshToken }),
        });
        if (!res.ok) {
          await this.clearTokens();
          return false;
        }
        const data = (await res.json()) as { tokens: AuthTokens };
        await this.setTokens(data.tokens);
        return true;
      } catch {
        return false;
      } finally {
        this.refreshInFlight = null;
      }
    })();

    return this.refreshInFlight;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit & { skipAuth?: boolean; retryOn401?: boolean } = {},
  ): Promise<T> {
    const { skipAuth = false, retryOn401 = true, ...init } = options;
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...((init.headers as Record<string, string>) || {}),
    };

    if (!skipAuth && this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    if (this.organizationId && !headers['X-Organization-Id']) {
      headers['X-Organization-Id'] = this.organizationId;
    }

    const response = await this.fetchFn(url, { ...init, headers });

    if (response.status === 401 && !skipAuth && retryOn401) {
      const refreshed = await this.tryRefreshTokens();
      if (refreshed) {
        return this.request<T>(endpoint, {
          ...options,
          retryOn401: false,
        });
      }
    }

    if (!response.ok) {
      let message = `HTTP ${response.status} ${response.statusText}`;
      let code = 'API_ERROR';
      let details: unknown;
      try {
        const body = await response.json();
        if (body?.error) {
          message = body.error.message ?? message;
          code = body.error.code ?? code;
          details = body.error.details;
        }
      } catch {
        // Ignore JSON parse errors
      }
      throw new ApiClientError(message, response.status, code, details);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  // --- System ---

  public async checkHealth() {
    return this.request<{ status: string; timestamp: string }>('/health', {
      skipAuth: true,
    });
  }

  // --- Auth ---

  public async register(input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    organizationName: string;
  }) {
    const data = await this.request<{
      user: BackendUser;
      organization: { id: string; name: string; slug: string };
      role: BackendMembershipRole;
      tokens: AuthTokens;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuth: true,
    });
    await this.setTokens(data.tokens);
    await this.setOrganizationId(data.organization.id);
    return data;
  }

  public async login(email: string, password: string) {
    const data = await this.request<{
      user: BackendUser;
      memberships: BackendMembershipSummary[];
      tokens: AuthTokens;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });
    await this.setTokens(data.tokens);
    if (data.memberships[0]) {
      await this.setOrganizationId(data.memberships[0].organizationId);
    }
    return data;
  }

  public async logout(): Promise<void> {
    if (this.refreshToken) {
      try {
        await this.request<void>('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken: this.refreshToken }),
          skipAuth: true,
        });
      } catch {
        // Always clear local tokens on logout
      }
    }
    await this.clearTokens();
  }

  public async getMe() {
    return this.request<{
      user: BackendUser;
      memberships: BackendMembershipSummary[];
    }>('/auth/me');
  }

  // --- Directory ---

  public async getCustomer(customerId: string) {
    return this.request<{ customer: BackendCustomer }>(
      `/customers/${encodeURIComponent(customerId)}`,
    );
  }

  public async getSite(siteId: string) {
    return this.request<{ site: BackendSite }>(
      `/sites/${encodeURIComponent(siteId)}`,
    );
  }

  public async listAssets(siteId?: string, page = 1, limit = 50) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (siteId) {
      params.set('siteId', siteId);
    }
    return this.request<{
      items: BackendAsset[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/assets?${params.toString()}`);
  }

  public async getAsset(assetId: string) {
    return this.request<{ asset: BackendAsset }>(
      `/assets/${encodeURIComponent(assetId)}`,
    );
  }

  // --- Work Orders & Field Execution ---

  public async listWorkOrders(page = 1, limit = 20) {
    return this.request<{
      items: BackendWorkOrder[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/work-orders?page=${page}&limit=${limit}`);
  }

  public async getWorkOrder(workOrderId: string) {
    return this.request<{ workOrder: BackendWorkOrder }>(
      `/work-orders/${encodeURIComponent(workOrderId)}`,
    );
  }

  public async listWorkOrderAuditEvents(workOrderId: string) {
    return this.request<{ events: BackendAuditEvent[] }>(
      `/work-orders/${encodeURIComponent(workOrderId)}/audit`,
    );
  }

  public async transitionWorkOrder(
    workOrderId: string,
    status: BackendWorkOrderStatus,
    notes?: string,
    idempotencyKey?: string,
  ) {
    return this.request<{ workOrder: BackendWorkOrder }>(
      `/work-orders/${encodeURIComponent(workOrderId)}/transition`,
      {
        method: 'POST',
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
        body: JSON.stringify({ status, notes }),
      },
    );
  }

  public async reportWorkOrderBlocked(
    workOrderId: string,
    category: string,
    notes: string,
  ) {
    return this.request<{ workOrder: BackendWorkOrder; blocker: BackendBlocker }>(
      `/work-orders/${encodeURIComponent(workOrderId)}/block`,
      {
        method: 'POST',
        body: JSON.stringify({ category, notes }),
      },
    );
  }

  public async submitChecklist(
    workOrderId: string,
    input: {
      itemKey: string;
      itemPrompt: string;
      responseType: 'YES_NO' | 'TEXT' | 'NUMBER';
      boolValue?: boolean;
      textValue?: string;
      numValue?: number;
    },
  ) {
    return this.request<{ checklistResponse: BackendChecklistResponse }>(
      `/work-orders/${encodeURIComponent(workOrderId)}/checklists`,
      { method: 'POST', body: JSON.stringify(input) },
    );
  }

  public async presignEvidenceUpload(
    workOrderId: string,
    contentType:
      | 'image/jpeg'
      | 'image/png'
      | 'image/webp'
      | 'application/pdf',
    fileSizeBytes: number,
  ) {
    return this.request<{
      objectKey: string;
      uploadUrl: string;
      publicUrl: string;
      expiresInSeconds: number;
    }>(
      `/work-orders/${encodeURIComponent(workOrderId)}/evidence/upload-url`,
      {
        method: 'POST',
        body: JSON.stringify({ contentType, fileSizeBytes }),
      },
    );
  }

  public async recordEvidence(
    workOrderId: string,
    input: { stage: 'BEFORE' | 'AFTER'; storageUrl: string; caption?: string },
  ) {
    return this.request<{ evidence: BackendEvidence }>(
      `/work-orders/${encodeURIComponent(workOrderId)}/evidence`,
      { method: 'POST', body: JSON.stringify(input) },
    );
  }

  public async recordSignature(
    workOrderId: string,
    input: {
      signerName: string;
      signerTitle?: string;
      signatureImageUrl: string;
    },
  ) {
    return this.request<{ signature: BackendSignature }>(
      `/work-orders/${encodeURIComponent(workOrderId)}/signature`,
      { method: 'POST', body: JSON.stringify(input) },
    );
  }

  // --- Push Notifications ---

  public async registerDeviceToken(
    token: string,
    platform: 'ios' | 'android' | 'web',
  ) {
    return this.request('/notifications/devices', {
      method: 'POST',
      body: JSON.stringify({ token, platform }),
    });
  }
}
