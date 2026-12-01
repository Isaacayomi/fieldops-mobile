import type { TechnicianService } from './contracts/TechnicianService';
import type { AuthService } from './contracts/AuthService';
import { MockTechnicianService } from './mock/MockTechnicianService';
import { HttpTechnicianService } from './http/HttpTechnicianService';
import { LiveTechnicianService } from './http/LiveTechnicianService';
import { LiveMobileSupportService } from './http/LiveMobileSupportService';
import { HttpAuthService } from './http/HttpAuthService';
import { MockAuthService } from './mock/MockAuthService';
import { MockLocalCommands } from './mock/MockLocalCommands';
import type { MobileSupportService } from './contracts/MobileSupportService';
import { MockMobileSupportService } from './mock/MockMobileSupportService';
import { MobileBackendClient } from './api/backendClient';

const mockTechnicianService = new MockTechnicianService();
const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
export const isLiveApi = Boolean(apiUrl && apiUrl.length > 0);
const useLiveApi = isLiveApi;

export const backendClient = new MobileBackendClient(
  apiUrl ? { baseUrl: apiUrl } : {},
);

// Composition boundary: live fieldops-api when EXPO_PUBLIC_API_URL is set, with in-memory mock fallback.
export const technicianService: TechnicianService = useLiveApi
  ? new LiveTechnicianService(backendClient)
  : new HttpTechnicianService(undefined, mockTechnicianService);

export const authService: AuthService = useLiveApi
  ? new HttpAuthService(backendClient)
  : new MockAuthService();

export const localCommands = new MockLocalCommands(technicianService);

export const mobileSupportService: MobileSupportService = useLiveApi
  ? new LiveMobileSupportService(backendClient, technicianService)
  : new MockMobileSupportService(technicianService);
