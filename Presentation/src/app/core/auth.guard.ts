import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { AuthService } from './auth.service';
import { RoleId } from './models';
export const authGuard: CanActivateFn = route => {
  const auth = inject(AuthService); const router = inject(Router);
  const roles = route.data['roles'] as RoleId[] | undefined;
  return auth.ensureSession().pipe(map(ok => !ok ? router.createUrlTree(['/login']) : !roles || auth.hasRole(roles) || router.createUrlTree(['/403'])));
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.ensureSession().pipe(map(ok => ok ? router.createUrlTree(['/inicio']) : true));
};
