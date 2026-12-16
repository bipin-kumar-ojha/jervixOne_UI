import { inject, Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  CanActivateChild,
  CanActivateFn,
  GuardResult,
  MaybeAsync,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { map } from 'rxjs';
import { ModuleService } from '../services/module.service';
import { AlertService } from '../services/alert.service';
import { AuthService } from '../services/auth.service';

export const moduleGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
): MaybeAsync<GuardResult> => {
  const moduleService = inject(ModuleService);
  const alertService = inject(AlertService);
  const authService = inject(AuthService);
  const router = inject(Router);

  // If not logged in, let AuthGuard handle redirection to login
  if (!authService.isLoggedIn()) {
    return true;
  }

  const targetUrl = state.url ? state.url.split('?')[0].split('#')[0].replace(/\/+$/, '') : '';

  // Safe root fallback routes
  const exactAllowedRoutes = ['', '/', '/app'];
  if (exactAllowedRoutes.includes(targetUrl)) {
    return true;
  }

  // Safe base landing & profile routes (non-modular system pages)
  const prefixAllowedRoutes = [
    '/app/home',
    '/app/dashboard',
    '/app/welcome',
    '/app/organizations/user-profile',
    '/app/user-profile',
  ];

  if (prefixAllowedRoutes.some((path) => targetUrl === path || targetUrl.startsWith(path + '/'))) {
    return true;
  }

  const checkAccess = (): boolean | UrlTree => {
    // 1. Check by explicit route data['moduleCode'] if present
    const requiredModuleCode = route.data?.['moduleCode'] as string | undefined;
    if (requiredModuleCode) {
      if (moduleService.hasModule(requiredModuleCode)) {
        return true;
      }
      alertService.warning(
        'Access Restricted',
        'This module is currently inactive or not available for your organization.'
      );
      return router.createUrlTree(['/app/home']);
    }

    // 2. Check by URL path matching against active/entitled modules
    if (moduleService.hasRouteAccess(targetUrl)) {
      return true;
    }

    // Module is inactive or forbidden for this organization
    alertService.warning(
      'Access Restricted',
      'This module is currently inactive or not available for your organization.'
    );
    return router.createUrlTree(['/app/home']);
  };

  // If active modules are already loaded in memory, evaluate immediately
  if (moduleService.loaded()) {
    return checkAccess();
  }

  // If modules are not yet loaded (e.g. hard refresh or bookmarked link), load asynchronously first
  return moduleService.loadModules(true).pipe(
    map(() => checkAccess())
  );
};

@Injectable({
  providedIn: 'root',
})
export class ModuleGuard implements CanActivate, CanActivateChild {
  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): MaybeAsync<GuardResult> {
    return moduleGuard(route, state);
  }

  canActivateChild(
    childRoute: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): MaybeAsync<GuardResult> {
    return moduleGuard(childRoute, state);
  }
}
