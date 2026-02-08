export interface JwtPayload {
  sub: string;
  email: string;
  isAdmin: boolean;
  tenantId?: string;
}
