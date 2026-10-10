import type { Session } from '../../features/auth/model';
export const demoAccount = {
  email: 'amina@fieldops.example',
  password: 'fieldops-demo',
} as const;
export const demoSession: Session = {
  user: { id: 'user-amina', name: 'Amina Bello', email: demoAccount.email },
  activeOrganizationId: null,
  memberships: [
    {
      organizationId: 'org-delta',
      organizationName: 'Delta Plant Services',
      timezone: 'Africa/Lagos',
      technicianId: 'tech-amina',
      role: 'technician',
    },
    {
      organizationId: 'org-coast',
      organizationName: 'Coast Facilities',
      timezone: 'Africa/Lagos',
      technicianId: 'tech-amina-coast',
      role: 'technician',
    },
  ],
};
