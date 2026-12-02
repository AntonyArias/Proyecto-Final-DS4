import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, NavigationCancel, NavigationError, NavigationSkipped, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { RoleId } from './core/models';
import { ThemeService } from './core/theme.service';
import { FeedbackModalComponent } from './shared/feedback-modal.component';
import { AppIconComponent, AppIconName } from './shared/icon.component';

interface NavItem { label: string; icon: AppIconName; path: string; roles: RoleId[]; }
@Component({ selector: 'app-root', standalone: true, imports: [RouterOutlet, RouterLink, RouterLinkActive, AppIconComponent, FeedbackModalComponent], templateUrl: './app.component.html' })
export class AppComponent {
  readonly navigationPending = signal(true);
  readonly navigationFailed = signal(false);
  retryNavigation() { void this.router.navigateByUrl('/login'); }
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly currentPath = signal(this.router.url.split(/[?#]/, 1)[0]);
  readonly nav: NavItem[] = [
    { label: 'Inicio', icon: 'home', path: '/inicio', roles: [1, 2, 3] },
    { label: 'Usuarios', icon: 'users', path: '/admin/usuarios', roles: [1] },
    { label: 'Clientes', icon: 'client', path: '/admin/clientes', roles: [1] },
    { label: 'Servicios', icon: 'services', path: '/admin/servicios', roles: [1] },
    { label: 'Solicitudes', icon: 'request', path: '/admin/solicitudes', roles: [1] },
    { label: 'Cotizaciones', icon: 'quote', path: '/admin/cotizaciones', roles: [1] },
    { label: 'Mis cotizaciones', icon: 'quote', path: '/cliente/cotizaciones', roles: [3] },
    { label: 'Solicitar cotización', icon: 'request', path: '/solicitar', roles: [3] },
    { label: 'Mis solicitudes', icon: 'request', path: '/cliente/solicitudes', roles: [3] },
    { label: 'Proyectos', icon: 'project', path: '/admin/proyectos', roles: [1] },
    { label: 'Bitácoras', icon: 'logs', path: '/admin/bitacoras', roles: [1] },
    { label: 'Mis proyectos', icon: 'project', path: '/cliente/proyectos', roles: [3] },
    { label: 'Proyectos asignados', icon: 'project', path: '/tecnico/proyectos', roles: [2] },
    { label: 'Visitas de campo', icon: 'visit', path: '/tecnico/visitas', roles: [2] },
    { label: 'Mis bitácoras', icon: 'logs', path: '/tecnico/bitacoras', roles: [2] },
    { label: 'Pagos', icon: 'payment', path: '/admin/pagos', roles: [1] },
    { label: 'Mis pagos', icon: 'payment', path: '/cliente/pagos', roles: [3] },
    { label: 'Documentos', icon: 'document', path: '/cliente/documentos', roles: [3] },
    { label: 'Reportes', icon: 'report', path: '/reportes', roles: [1, 2, 3] }
  ];
  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationStart) { this.navigationPending.set(true); this.navigationFailed.set(false); }
      if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError || event instanceof NavigationSkipped) this.navigationPending.set(false);
      if (event instanceof NavigationError) this.navigationFailed.set(true);
      if (event instanceof NavigationEnd) this.currentPath.set(event.urlAfterRedirects.split(/[?#]/, 1)[0]);
    });
  }
  visibleNav() { const role = this.auth.user()?.rol_id; return this.nav.filter(item => role && item.roles.includes(role)); }
  roleName(role: number | undefined) { return role === 1 ? 'Administrador' : role === 2 ? 'Técnico de campo' : 'Cliente'; }
  initials() { return (this.auth.user()?.nombre_completo || this.auth.user()?.username || 'GF').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
  logout() { this.auth.logout().subscribe(); }
  get isPublic() { return this.currentPath() === '/solicitar'; }
  showShell() { return this.auth.loggedIn() && !this.isPublic && this.currentPath() !== '/registro'; }
}
