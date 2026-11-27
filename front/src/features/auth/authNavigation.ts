import type { UserDto } from "../../types/api";

export function getAuthenticatedLanding(user: Pick<UserDto, "isAdmin">): string {
  return user.isAdmin ? "/admin" : "/dashboard";
}
