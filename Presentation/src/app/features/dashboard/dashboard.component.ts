import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { PageResult, RoleId } from '../../core/models';
import { apiError } from '../../shared/errors';

@Component({
  standalone: true, imports: [RouterLink], template: `
  <section class="page-wrap">
    <header class="page-heading"><div><p class="eyebrow">GESTIÓN AMBIENTAL Y FORESTAL</p><h1>{{heading()}}</h1><p class="muted">{{subtitle()}}</p></div><button class="button button-outline" (click)="load()">↻ Actualizar</button></header>
    <section class="hero-banner"><div class="hero-content"><span class="eyebrow">{{heroLabel()}}</span><h2>{{heroTitle()}}</h2><p>{{heroText()}}</p>@if(auth.user()?.rol_id===1){<div class="hero-actions"><a class="button button-primary" routerLink="/admin/cotizaciones">＋ Nueva cotización</a><a class="button button-light" routerLink="/admin/clientes">♙ Nuevo cliente</a><a class="button button-light" routerLink="/admin/pagos">▣ Registrar pago</a></div>}@if(auth.user()?.rol_id===2){<a class="button button-primary" routerLink="/tecnico/visitas">＋ Registrar visita</a>}@if(auth.user()?.rol_id===3){<a class="button button-primary" routerLink="/cliente/proyectos">Ver mis proyectos</a>}</div><div class="hero-forest" aria-hidden="true"><span>🌿</span></div></section>
    @if(error()){<div class="alert error">{{error()}}</div>}
    <section class="metric-grid">@for(metric of metrics();track metric.label){<article class="metric-card"><span class="metric-icon" [class]="'metric-icon '+metric.tone">{{metric.icon}}</span><div><span class="metric-label">{{metric.label}}</span><strong>{{metric.value}}</strong></div></article>}</section>
    <section class="dashboard-columns"><article class="panel"><div class="panel-heading"><h2>{{leftTitle()}}</h2><a class="text-link" [routerLink]="leftLink()">Ver todos →</a></div>@if(rows().length){<div class="table-scroll"><table><thead><tr><th>Proyecto</th><th>Cliente / ubicación</th><th>Estado</th></tr></thead><tbody>@for(row of rows();track row['id']){<tr><td><strong>{{row['nombre'] || row['nombre_proyecto'] || row['id']}}</strong></td><td>{{row['nombre_cliente'] || row['ubicacion'] || row['cliente'] || '—'}}</td><td><span class="status-pill">{{row['estado'] || 'Registrado'}}</span></td></tr>}</tbody></table></div>}@else if(!loading()){<div class="empty-state">No hay proyectos para mostrar.</div>}@if(loading()){<p class="loading-line">Cargando datos del servidor…</p>}</article>
      <article class="panel"><div class="panel-heading"><h2>{{rightTitle()}}</h2><a class="text-link" [routerLink]="rightLink()">Ver todos →</a></div>@if(sideRows().length){@for(row of sideRows();track row['id']){<div class="compact-record"><span class="metric-icon soft-green">{{sideIcon()}}</span><div class="record-main"><strong>{{row['nombre'] || row['nombre_servicio'] || row['tipo'] || row['observaciones'] || 'Registro'}}</strong><span>{{row['estado'] || row['fecha_captura'] || row['fecha_pago'] || row['descripcion'] || ''}}</span></div><span class="record-value">{{row['monto'] ? ('₡'+row['monto']) : ''}}</span></div>}}@else if(!loading()){<div class="empty-state">Sin registros recientes.</div>}</article></section>
    <section class="quick-links">@for(link of shortcuts();track link.path){<a class="quick-link" [routerLink]="link.path"><span>{{link.icon}}</span><strong>{{link.label}}</strong><small>{{link.detail}}</small><b>→</b></a>}</section>
  </section>
` })
export class DashboardComponent {
  readonly auth = inject(AuthService); private readonly api = inject(ApiService);
  loading = signal(true); error = signal(''); rows = signal<any[]>([]); sideRows = signal<any[]>([]);
  counts = signal({ projects: 0, quotes: 0, visits: 0, payments: 0 });
  private role(): RoleId { return this.auth.user()?.rol_id ?? 1; }
  constructor() { this.load(); }
  heading() { return this.role() === 1 ? 'Panel de gestión' : this.role() === 2 ? 'Panel de campo' : 'Portal del cliente'; }
  subtitle() { return this.role() === 1 ? 'Proyectos, cotizaciones y cobros de la consultora.' : this.role() === 2 ? 'Tus proyectos asignados y visitas de campo.' : 'Consulta el avance de tus proyectos y documentos.'; }
  heroLabel() { return this.role() === 3 ? 'PORTAL DEL CLIENTE' : 'GESTIÓN RESPONSABLE'; }
  heroTitle() { return this.role() === 1 ? 'Gestión ambiental, en un solo lugar' : this.role() === 2 ? 'Tus proyectos y visitas de campo' : `Bienvenido, ${this.auth.user()?.nombre_completo || this.auth.user()?.username}`; }
  heroText() { return this.role() === 1 ? 'Administra proyectos, equipos y pagos con información actualizada.' : this.role() === 2 ? 'Registra observaciones, ubicación y fotos de cada visita.' : 'Consulta el avance de tus proyectos y tus documentos.'; }
  leftTitle() { return this.role() === 1 ? 'Proyectos recientes' : this.role() === 2 ? 'Proyectos asignados' : 'Mis proyectos'; }
  leftLink() { return this.role() === 1 ? '/admin/proyectos' : this.role() === 2 ? '/tecnico/proyectos' : '/cliente/proyectos'; }
  rightTitle() { return this.role() === 1 ? 'Solicitudes recientes' : this.role() === 2 ? 'Bitácoras recientes' : 'Cotizaciones'; }
  rightLink() { return this.role() === 1 ? '/admin/solicitudes' : this.role() === 2 ? '/tecnico/visitas' : '/cliente/cotizaciones'; }
  sideIcon() { return this.role() === 1 ? '▧' : this.role() === 2 ? '▤' : '▤'; }
  metrics() {
    const c = this.counts();
    if (this.role() === 1) return [{ label: 'Proyectos activos', value: c.projects, icon: '▱', tone: 'soft-green' }, { label: 'Cotizaciones', value: c.quotes, icon: '▤', tone: 'soft-amber' }, { label: 'Visitas registradas', value: c.visits, icon: '⌖', tone: 'soft-blue' }, { label: 'Pagos registrados', value: c.payments, icon: '▣', tone: 'soft-green' }];
    if (this.role() === 2) return [{ label: 'Proyectos asignados', value: c.projects, icon: '▱', tone: 'soft-green' }, { label: 'Visitas registradas', value: c.visits, icon: '⌖', tone: 'soft-blue' }, { label: 'Cotizaciones relacionadas', value: c.quotes, icon: '▤', tone: 'soft-amber' }];
    return [{ label: 'Mis proyectos', value: c.projects, icon: '▱', tone: 'soft-green' }, { label: 'Cotizaciones', value: c.quotes, icon: '▤', tone: 'soft-amber' }, { label: 'Pagos', value: c.payments, icon: '▣', tone: 'soft-blue' }];
  }
  shortcuts() {
    if (this.role() === 1) return [{ label: 'Clientes', detail: 'Contactos y fincas', path: '/admin/clientes', icon: '♧' }, { label: 'Cotizaciones', detail: 'Ofertas por aprobar', path: '/admin/cotizaciones', icon: '▤' }, { label: 'Reportes', detail: 'Indicadores y mapa', path: '/reportes', icon: '▥' }];
    if (this.role() === 2) return [{ label: 'Proyectos asignados', detail: 'Trabajo de campo', path: '/tecnico/proyectos', icon: '▱' }, { label: 'Registrar visita', detail: 'GPS, notas y fotos', path: '/tecnico/visitas', icon: '⌖' }, { label: 'Reportes', detail: 'Visitas y mapa', path: '/reportes', icon: '▥' }];
    return [{ label: 'Mis proyectos', detail: 'Avance e historial', path: '/cliente/proyectos', icon: '▱' }, { label: 'Documentos', detail: 'Informes y evidencias', path: '/cliente/documentos', icon: '⇩' }, { label: 'Mis pagos', detail: 'Hitos de pago', path: '/cliente/pagos', icon: '▣' }];
  }
  load() {
    this.loading.set(true); this.error.set(''); const role = this.role();
    const empty = { data: [], pagination: { offset: 0, limit: 5, total: 0 } };
    const jobs = [this.api.page<any>('proyecto', 0, 5), role === 2 ? of(empty) : this.api.page<any>('cotizacion', 0, 5), this.api.page<any>('visita', 0, 5), role === 2 ? of(empty) : this.api.page<any>('pago', 0, 5), role === 1 ? this.api.page<any>('solicitud', 0, 4) : role === 2 ? this.api.page<any>('visita', 0, 4) : this.api.page<any>('cotizacion', 0, 4)];
    forkJoin(jobs).subscribe({
      next: ([projects, quotes, visits, payments, side]) => {
        this.rows.set(projects.data || []); this.sideRows.set(side.data || []);
        this.counts.set({ projects: projects.pagination?.total ?? projects.data?.length ?? 0, quotes: quotes.pagination?.total ?? quotes.data?.length ?? 0, visits: visits.pagination?.total ?? visits.data?.length ?? 0, payments: payments.pagination?.total ?? payments.data?.length ?? 0 }); this.loading.set(false);
      }, error: e => { this.loading.set(false); this.error.set(apiError(e)); }
    });
  }
}
