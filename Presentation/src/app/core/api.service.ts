import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { EntityKey, PageResult } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl.replace(/\/$/, '');
  get<T>(path: string, params?: Record<string, string | number | boolean | null | undefined>) {
    let query = new HttpParams();
    for (const [key, value] of Object.entries(params ?? {})) if (value !== null && value !== undefined && value !== '') query = query.set(key, value);
    return this.http.get<T>(`${this.base}${path}`, { params: query, timeout: environment.requestTimeoutMs });
  }
  post<T>(path: string, body: unknown) { return this.http.post<T>(`${this.base}${path}`, body, {timeout: environment.requestTimeoutMs}); }
  put<T>(path: string, body: unknown) { return this.http.put<T>(`${this.base}${path}`, body, {timeout: environment.requestTimeoutMs}); }
  delete<T>(path: string, body?: unknown) { return this.http.delete<T>(`${this.base}${path}`, { body, timeout: environment.requestTimeoutMs }); }
  blob(path: string) { return this.http.get(`${this.base}${path}`, { responseType: 'blob', timeout: environment.requestTimeoutMs }); }
  page<T>(entity: EntityKey, offset = 0, limit = 20, filters: Record<string, string | number | null> = {}) { return this.get<PageResult<T>>(`/${entity}/filter/${offset}/${limit}`, filters); }
  one<T>(entity: EntityKey, id: string | number) { return this.get<T>(`/${entity}/${id}`); }
}
