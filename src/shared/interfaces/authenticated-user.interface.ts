export interface AuthenticatedUser {
  id: string;
  email: string;
  isAdmin: boolean;
  tenantId?: string;
}
