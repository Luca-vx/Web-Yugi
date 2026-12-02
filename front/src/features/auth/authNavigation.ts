import type { UserDto } from '../../types/api';

export function getAuthenticatedLanding(
  user: Pick<UserDto, 'isAdmin' | 'mustChangePassword'>,
): string {
  if (user.mustChangePassword) return '/conta';
  return user.isAdmin ? '/admin' : '/dashboard';
}
