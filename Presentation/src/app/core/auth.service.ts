import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ClientRegistration, RoleId, SessionTokens, SessionUser } from './models';

const ACCESS = 'forestal.access';
const REFRESH = 'forestal.refresh';
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly base = environment.apiUrl.replace(/\/$/, '');
  private refreshInFlight?: Observable<boolean>;
  readonly user = signal<SessionUser | null>(this.readUser());
  readonly loggedIn = computed(() => !!this.token && !!this.user());
  get token(): string | null { return localStorage.getItem(ACCESS); }
  get refreshToken(): string | null { return localStorage.getItem(REFRESH); }
  login(username: string, password: string) { return this.http.post<SessionTokens>(`${this.base}/auth/login`, { username, password }, {timeout: environment.requestTimeoutMs}).pipe(tap(tokens => this.save(tokens))); }
  register(data: ClientRegistration) { return this.http.post(`${this.base}/auth/register`, data, {timeout: environment.requestTimeoutMs}); }
  refresh(): Observable<boolean> {
    if (this.refreshInFlight) return this.refreshInFlight;
    const tkRef = this.refreshToken;
    if (!tkRef) return of(false);
    this.refreshInFlight = this.http.post<SessionTokens>(`${this.base}/auth/refresh`, { tkRef }, {timeout: environment.requestTimeoutMs}).pipe(
      tap(tokens => this.save(tokens)), map(() => true),
      catchError(() => { this.clear(); void this.router.navigateByUrl('/login'); return of(false); }),
      finalize(() => { this.refreshInFlight = undefined; }), shareReplay(1)
    );
    return this.refreshInFlight;
  }
  ensureSession(): Observable<boolean> { return this.loggedIn() ? of(true) : this.refreshToken ? this.refresh() : of(false); }
  logout() {
    const id = this.user()?.id;
    const request = id && this.token ? this.http.delete(`${this.base}/auth/logout/${encodeURIComponent(id)}`, {timeout: environment.requestTimeoutMs}).pipe(catchError(() => of(null))) : of(null);
    return request.pipe(tap(() => { this.clear(); void this.router.navigateByUrl('/login'); }));
  }
  hasRole(roles: RoleId[]) { const role = this.user()?.rol_id; return !!role && roles.includes(role); }
  save(tokens: SessionTokens) { localStorage.setItem(ACCESS, tokens.token); localStorage.setItem(REFRESH, tokens.tkRef); this.user.set(tokens.user); }
  clear() { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); this.user.set(null); for (const key of Object.keys(localStorage)) if (key.startsWith('forestal.projects.')) localStorage.removeItem(key); }
  private readUser(): SessionUser | null {
    try {
      const token = localStorage.getItem(ACCESS); if (!token) return null;
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (!payload.exp || payload.exp * 1000 <= Date.now() || payload.token_use === 'refresh') { localStorage.removeItem(ACCESS); return null; }
      const rol_id = Number(payload.rol_id) as RoleId;
      if (![1, 2, 3].includes(rol_id)) { this.clearSaved(); return null; }
      return { id: String(payload.sub), username: payload.username, rol_id };
    } catch { this.clearSaved(); return null; }
  }
  private clearSaved() { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); }
}
