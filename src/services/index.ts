import type { TechnicianService } from './contracts/TechnicianService';
import type { AuthService } from './contracts/AuthService';
import { MockTechnicianService } from './mock/MockTechnicianService';
import { MockAuthService } from './mock/MockAuthService';
import { MockLocalCommands } from './mock/MockLocalCommands';
import type { MobileSupportService } from './contracts/MobileSupportService';
import { MockMobileSupportService } from './mock/MockMobileSupportService';
// Only this composition boundary selects mock implementations.
export const technicianService: TechnicianService = new MockTechnicianService();
export const authService: AuthService = new MockAuthService();
export const localCommands = new MockLocalCommands(technicianService);

export const mobileSupportService: MobileSupportService =
  new MockMobileSupportService(technicianService);
