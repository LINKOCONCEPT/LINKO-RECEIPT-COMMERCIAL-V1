export type Permission = string;
export type AuthenticatedPrincipal = { userId: string; tenantId: string; permissions: ReadonlySet<Permission> };
/** Deny by default. Call only after a verified server-side session has populated the principal. */
export function hasPermission(principal: AuthenticatedPrincipal | null, permission: Permission): boolean {
  return Boolean(principal && principal.permissions.has(permission));
}
