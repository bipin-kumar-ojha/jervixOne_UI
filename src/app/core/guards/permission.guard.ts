import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionService } from '../services/permission.service';

export const permissionGuard: CanActivateFn = (route) => {
  const permissionService = inject(PermissionService);
  const router = inject(Router);
  const permission = route.data['permission'] as string | undefined;

  return !permission || permissionService.has(permission)
    ? true
    : router.createUrlTree(['/app/home']);
};
