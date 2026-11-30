import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { RoleId } from './core/models';

interface NavItem { label: string; icon: string; path: string; roles: RoleId[]; }
@Component({ selector: 'app-root', standalone: true, imports: [RouterOutlet, RouterLink, RouterLinkActive], templateUrl: './app.component.html' })
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly nav: NavItem[] = [
    { label: 'Inicio', icon: '⌂', path: '/inicio', roles: [1, 2, 3] },
    { label: 'Usuarios', icon: '♙', path: '/admin/usuarios', roles: [1] },
    { label: 'Clientes', icon: '♧', path: '/admin/clientes', roles: [1] },
    { label: 'Servicios', icon: '▤', path: '/admin/servicios', roles: [1] },
    { label: 'Solicitudes', icon: '▧', path: '/admin/solicitudes', roles: [1] },
    { label: 'Cotizaciones', icon: '▤', path: '/admin/cotizaciones', roles: [1, 3] },
    { label: 'Proyectos', icon: '▱', path: '/admin/proyectos', roles: [1] },
    { label: 'Bitácoras', icon: '▤', path: '/admin/bitacoras', roles: [1] },
    { label: 'Mis proyectos', icon: '▱', path: '/cliente/proyectos', roles: [3] },
    { label: 'Proyectos asignados', icon: '▱', path: '/tecnico/proyectos', roles: [2] },
    { label: 'Visitas de campo', icon: '⌖', path: '/tecnico/visitas', roles: [2] },
    { label: 'Pagos', icon: '▣', path: '/admin/pagos', roles: [1] },
    { label: 'Mis pagos', icon: '▣', path: '/cliente/pagos', roles: [3] },
    { label: 'Documentos', icon: '⇩', path: '/cliente/documentos', roles: [3] },
    { label: 'Reportes', icon: '▥', path: '/reportes', roles: [1, 2, 3] }
  ];
  visibleNav() { const role = this.auth.user()?.rol_id; return this.nav.filter(item => role && item.roles.includes(role)); }
  roleName(role: number | undefined) { return role === 1 ? 'Administrador' : role === 2 ? 'Técnico de campo' : 'Cliente'; }
  initials() { return (this.auth.user()?.nombre_completo || this.auth.user()?.username || 'GF').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
  logout() { this.auth.logout().subscribe(); }
  get isPublic() { return this.router.url === '/solicitar'; }
}
