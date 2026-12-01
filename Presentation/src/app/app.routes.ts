import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent) },
  { path: 'registro', canActivate: [guestGuard], loadComponent: () => import('./features/auth/register.component').then(m => m.RegisterComponent) },
  { path: 'solicitar', loadComponent: () => import('./features/public-request.component').then(m => m.PublicRequestComponent) },
  { path: 'inicio', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
  { path: 'admin/usuarios', canActivate: [authGuard], data: { roles: [1], entity: 'usuario' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'admin/clientes', canActivate: [authGuard], data: { roles: [1], entity: 'cliente' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'admin/servicios', canActivate: [authGuard], data: { roles: [1], entity: 'servicio' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'admin/solicitudes', canActivate: [authGuard], data: { roles: [1], entity: 'solicitud' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'admin/cotizaciones', canActivate: [authGuard], data: { roles: [1], entity: 'cotizacion' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'admin/proyectos', canActivate: [authGuard], data: { roles: [1], entity: 'proyecto' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'admin/pagos', canActivate: [authGuard], data: { roles: [1], entity: 'pago' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'admin/bitacoras', canActivate: [authGuard], data: { roles: [1], entity: 'visita' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'cliente/proyectos', canActivate: [authGuard], data: { roles: [3], entity: 'proyecto' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'cliente/solicitudes', canActivate: [authGuard], data: { roles: [3], entity: 'solicitud' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'cliente/cotizaciones', canActivate: [authGuard], data: { roles: [3], entity: 'cotizacion' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'cliente/pagos', canActivate: [authGuard], data: { roles: [3], entity: 'pago' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'cliente/documentos', canActivate: [authGuard], data: { roles: [3] }, loadComponent: () => import('./features/client-documents.component').then(m => m.ClientDocumentsComponent) },
  { path: 'tecnico/proyectos', canActivate: [authGuard], data: { roles: [2], entity: 'proyecto' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'tecnico/visitas', canActivate: [authGuard], data: { roles: [2], entity: 'visita' }, loadComponent: () => import('./features/technician-visits.component').then(m => m.TechnicianVisitsComponent) },
  { path: 'tecnico/bitacoras', canActivate: [authGuard], data: { roles: [2], entity: 'visita' }, loadComponent: () => import('./features/resource-page.component').then(m => m.ResourcePageComponent) },
  { path: 'reportes', canActivate: [authGuard], data: { roles: [1, 2, 3] }, loadComponent: () => import('./features/reports.component').then(m => m.ReportsComponent) },
  { path: '403', loadComponent: () => import('./features/error.component').then(m => m.ErrorComponent) },
  { path: '**', loadComponent: () => import('./features/error.component').then(m => m.ErrorComponent) }
];
