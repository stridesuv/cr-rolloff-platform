import { UserRole } from "@/types/domain";

export const rolePermissions: Record<UserRole, string[]> = {
  CUSTOMER: ["book:ride", "view:membership", "view:receipt", "chat:driver"],
  DRIVER: ["view:assignment", "update:trip-status", "view:earnings"],
  SECURITY: ["view:assignment", "view:principal", "update:security-status"],
  ADMIN: [
    "manage:bookings",
    "manage:drivers",
    "manage:fleet",
    "manage:memberships",
    "manage:pricing",
    "manage:support",
  ],
  CONCIERGE: ["review:requests", "update:concierge"],
};

export function can(role: UserRole, permission: string) {
  return rolePermissions[role]?.includes(permission) ?? false;
}
