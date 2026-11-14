import type { TechnicianService } from './contracts/TechnicianService';
import type { AuthService } from './contracts/AuthService';
import { MockTechnicianService } from './mock/MockTechnicianService';
import { HttpTechnicianService } from './http/HttpTechnicianService';
import { MockAuthService } from './mock/MockAuthService';
import { MockLocalCommands } from './mock/MockLocalCommands';
import type { MobileSupportService } from './contracts/MobileSupportService';
import { MockMobileSupportService } from './mock/MockMobileSupportService';

const mockTechnicianService = new MockTechnicianService();

// Composition boundary: HTTP service when EXPO_PUBLIC_API_URL is configured, with in-memory mock fallback.
export const technicianService: TechnicianService = new HttpTechnicianService(
  process.env.EXPO_PUBLIC_API_URL,
  mockTechnicianService,
);
export const authService: AuthService = new MockAuthService();
export const localCommands = new MockLocalCommands(technicianService);

export const mobileSupportService: MobileSupportService =
  new MockMobileSupportService(technicianService);
