import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService); const api = environment.apiUrl.replace(/\/$/, '');
  const isApi = request.url === api || request.url.startsWith(`${api}/`); const isAuth = /\/auth\/(login|register|refresh)$/.test(request.url);
  const outgoing = isApi && auth.token && !isAuth ? request.clone({ setHeaders: { Authorization: `Bearer ${auth.token}` } }) : request;
  return next(outgoing).pipe(catchError((error: HttpErrorResponse) => {
    if (error.status !== 401 || !isApi || isAuth || !auth.refreshToken) return throwError(() => error);
    return auth.refresh().pipe(switchMap(ok => ok ? next(request.clone({ setHeaders: { Authorization: `Bearer ${auth.token}` } })) : throwError(() => error)));
  }));
};
