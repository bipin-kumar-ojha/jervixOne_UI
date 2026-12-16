import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { AlertService } from '../services/alert.service';

export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const alertService = inject(AlertService);
  const router = inject(Router);

  const rawToken =
    authService.getToken() ||
    localStorage.getItem('access_token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('token') ||
    localStorage.getItem('jwt');

  let authReq = req;

  if (rawToken) {
    const formattedToken = rawToken.startsWith('Bearer ') ? rawToken : `Bearer ${rawToken}`;
    authReq = req.clone({
      setHeaders: {
        Authorization: formattedToken,
      },
    });
  }

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) {
          // If 401 on login endpoint itself, let the login form show credentials error
          if (!req.url.includes('auth/login')) {
            authService.logout();
            if (!router.url.includes('/auth/login')) {
              router.navigate(['/auth/login']);
            }
          }
        } else if (error.status === 403) {
          const code = error.error?.code;
          const msg = error.error?.message || 'Access Forbidden';
          if (code === 'MODULE_DISABLED' || msg.toLowerCase().includes('not available for your organization')) {
            alertService.warning(
              'Module Unavailable',
              msg || 'This module is not available for your organization.'
            );
          }
        }
      }
      return throwError(() => error);
    })
  );
};

// Also export camelCase alias for standard conventions
export const authInterceptor: HttpInterceptorFn = AuthInterceptor;
