import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionService } from '../services/permission.service';

export const permissionGuard: CanActivateFn = (route) => {
  const permissionService = inject(PermissionService);
  const router = inject(Router);
  const permission = route.data['permission'] as string | undefined;
  const permissions = route.data['permissions'] as string[] | undefined;
  const hasAccess = permissions?.length
    ? permissions.some((item) => permissionService.has(item))
    : !permission || permissionService.has(permission);

  return hasAccess
    ? true
    : router.createUrlTree(['/app/home']);
};
