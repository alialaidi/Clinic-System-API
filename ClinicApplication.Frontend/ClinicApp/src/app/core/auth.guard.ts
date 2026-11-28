import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.getStoredUser();
  const token = auth.getAccessToken();
  const expiry = user ? Date.parse(user.expiresAtUtc) : Number.NaN;
  if (!user || !token || !Number.isFinite(expiry) || expiry <= Date.now()) {
    auth.logout();
    return router.createUrlTree(['/login']);
  }

  if (
    route.data['role'] &&
    user.role.toLowerCase() !== String(route.data['role']).toLowerCase()
  ) {
    const home = auth.getRoleRoute(user.role);
    return router.createUrlTree([home ?? '/login']);
  }
  return true;
};
