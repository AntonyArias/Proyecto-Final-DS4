import { AfterViewInit, Component, ElementRef, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormField, FormRoot, form, min, validate } from '@angular/forms/signals';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { apiError } from '../shared/errors';
import { FeedbackService } from '../shared/feedback.service';
import { EMPTY, expand, reduce } from 'rxjs';

interface ReportDefinition { title: string; endpoint: string; description: string; }
declare global { interface Window { L?: any; } }

@Component({
  standalone: true,
  imports: [FormField, FormRoot, DatePipe],
  template: `
    <section class="page-wrap">
      <header class="page-heading"><div><p class="eyebrow">INDICADORES</p><h1>Reportes y mapa</h1><p class="muted">Resultados consultados directamente desde el backend y limitados a tu alcance de acceso.</p></div></header>
      <article class="panel report-filters"><form [formRoot]="filterForm">
        <div class="panel-heading"><div><h2>Filtros</h2><p class="muted">Usa IDs para servicio, cliente o proyecto. Las fechas aplican al periodo seleccionado.</p></div><button type="submit" class="button button-primary" [disabled]="filterForm().invalid()">Aplicar filtros</button></div>
        <div class="filter-grid"><label>Servicio ID<input type="number" [formField]="filterForm.servicio_id"/></label><label>Cliente ID<input type="number" [formField]="filterForm.cliente_id"/></label><label>Proyecto ID<input type="number" [formField]="filterForm.proyecto_id"/></label><label>Desde<input type="date" [formField]="filterForm.desde"/></label><label>Hasta<input type="date" [formField]="filterForm.hasta"/></label></div>
      <p class="muted">Las fechas filtran ingresos, visitas y mapa. Proyectos por estado muestra el estado actual.</p>@if(filterForm.hasta().invalid()){<p class="field-error" role="alert">{{filterForm.hasta().errors()[0]?.message}}</p>}</form></article>
      <section class="reports-grid">
        @for(report of visibleReports();track report.endpoint){
          <article class="panel report-card">
            <div class="panel-heading"><div><h2>{{report.title}}</h2><p class="muted">{{report.description}}</p></div><button class="button button-ghost" (click)="export(report.endpoint)" [disabled]="!data()[report.endpoint]?.length">⇩ CSV</button></div>
            @if(report.endpoint==='/reporte/proyectos-estado' && data()[report.endpoint]?.length){<div class="bar-chart">@for(row of data()[report.endpoint];track row.estado){<div class="bar-row"><span>{{row.estado}}</span><div class="bar-track"><i [style.width.%]="barWidth(row.total,report.endpoint)"></i></div><strong>{{row.total}}</strong></div>}</div>}
            @if(report.endpoint==='/reporte/ingresos' && data()[report.endpoint]?.length){<div class="revenue-total"><span>Total recibido en resultados</span><strong>₡{{incomeTotal()}}</strong></div>}
            @if(report.endpoint==='/reporte/mapa'){
              <div class="coordinate-map"><div #visitMap class="visit-map" role="application" aria-label="Mapa real de sitios visitados"></div></div>
              <div class="map-legend"><span>{{mapPoints().length}} visitas con coordenadas</span><span>© OpenStreetMap contributors</span></div>
              @if(mapLoadError()){<p class="map-error">{{mapLoadError()}}</p>}
              @if(selectedMap()){<p class="selected-map"><strong>{{selectedMap()?.proyecto || ('Proyecto '+selectedMap()?.proyecto_id)}}</strong> · {{selectedMap()?.fecha_captura | date:'medium'}} · {{selectedMap()?.latitud}}, {{selectedMap()?.longitud}}</p>}
            }
            @if(loading()[report.endpoint]){<p class="loading-line">Consultando reporte…</p>}
            @else if(data()[report.endpoint]?.length){<div class="table-scroll"><table><thead><tr>@for(col of columns(report.endpoint);track col){<th>{{label(col)}}</th>}</tr></thead><tbody>@for(row of data()[report.endpoint];track $index){<tr>@for(col of columns(report.endpoint);track col){<td>{{format(row[col])}}</td>}</tr>}</tbody></table></div><p class="report-count">{{data()[report.endpoint].length}} resultados cargados</p>}
            @else if(report.endpoint!='/reporte/mapa'){<div class="empty-state">No hay resultados con estos filtros.</div>}
            @else if(!mapLoadError()){<div class="empty-state">No hay visitas con coordenadas para mostrar.</div>}
          </article>
        }
      </section>
    </section>
  `
})
export class ReportsComponent implements AfterViewInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly feedback = inject(FeedbackService);
  @ViewChild('visitMap') private visitMapElement?: ElementRef<HTMLDivElement>;

  readonly reports: ReportDefinition[] = [
    { title: 'Ingresos por servicio y cliente', endpoint: '/reporte/ingresos', description: 'Suma de pagos recibidos, agrupada por cliente y servicio.' },
    { title: 'Proyectos por estado', endpoint: '/reporte/proyectos-estado', description: 'Conteo de proyectos segun su estado actual.' },
    { title: 'Visitas por proyecto y periodo', endpoint: '/reporte/visitas', description: 'Visitas registradas en el periodo seleccionado.' },
    { title: 'Mapa de sitios visitados', endpoint: '/reporte/mapa', description: 'Ubicaciones reales de las visitas sincronizadas.' }
  ];
  readonly filters = signal({ servicio_id: null as number | null, cliente_id: null as number | null, proyecto_id: null as number | null, desde: '', hasta: '' });
  readonly filterForm = form(this.filters, schema => {
    min(schema.servicio_id, 1); min(schema.cliente_id, 1); min(schema.proyecto_id, 1);
    validate(schema.hasta, ({value, valueOf}) => value() && valueOf(schema.desde) && value() < valueOf(schema.desde) ? {kind: 'range', message: 'Hasta debe ser posterior o igual a Desde.'} : null);
  }, {submission: {action: async () => {this.loadAll();}}});
  data = signal<Record<string, any[]>>({});
  loading = signal<Record<string, boolean>>({});
  selectedMap = signal<any | null>(null);
  mapLoadError = signal('');
  private map: any;
  private markerLayer: any;
  private resizeObserver?: ResizeObserver;
  private leafletPromise?: Promise<any>;

  constructor() { this.loadAll(); }
  ngAfterViewInit() { void this.initializeMap(); }
  ngOnDestroy() { this.resizeObserver?.disconnect(); this.map?.remove(); }

  visibleReports() { return this.auth.user()?.rol_id === 2 ? this.reports.filter(report => report.endpoint !== '/reporte/ingresos') : this.reports; }

  loadAll() {
    if (this.filterForm().invalid()) return;
    for (const report of this.visibleReports()) {
      this.loading.update(value => ({ ...value, [report.endpoint]: true }));
      const params: any = { cliente_id: this.filters().cliente_id || undefined, servicio_id: this.filters().servicio_id || undefined, proyecto_id: this.filters().proyecto_id || undefined, offset: 0, limit: 100 };
      if (this.filters().desde) params.desde = new Date(`${this.filters().desde}T00:00:00`).toISOString();
      if (this.filters().hasta) params.hasta = new Date(`${this.filters().hasta}T23:59:59`).toISOString();
      this.api.get<any>(report.endpoint, params).pipe(
        expand(page => { const pagination = page?.pagination; if (!pagination || pagination.offset + pagination.limit >= pagination.total) return EMPTY; return this.api.get<any>(report.endpoint, { ...params, offset: pagination.offset + pagination.limit }); }),
        reduce((all, page) => all.concat(Array.isArray(page) ? page : page?.data || page?.items || []), [] as any[])
      ).subscribe({
        next: rows => { this.data.update(value => ({ ...value, [report.endpoint]: rows })); this.loading.update(value => ({ ...value, [report.endpoint]: false })); if (report.endpoint === '/reporte/mapa') this.syncMapMarkers(); },
        error: error => { this.loading.update(value => ({ ...value, [report.endpoint]: false })); this.feedback.error(apiError(error), `No se pudo cargar: ${report.title}`); this.data.update(value => ({ ...value, [report.endpoint]: [] })); if (report.endpoint === '/reporte/mapa') this.syncMapMarkers(); }
      });
    }
  }

  columns(endpoint: string) { const rows = this.data()[endpoint] || []; return rows.length ? Object.keys(rows[0]) : []; }
  mapPoints() { return (this.data()['/reporte/mapa'] || []).filter(row => { const lat = Number(row.latitud), lon = Number(row.longitud); return Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lon) && lon >= -180 && lon <= 180; }); }
  barWidth(value: any, endpoint: string) { const rows = this.data()[endpoint] || []; const max = Math.max(1, ...rows.map(row => Number(row.total) || 0)); return 100 * (Number(value) || 0) / max; }
  incomeTotal() { return (this.data()['/reporte/ingresos'] || []).reduce((sum, row) => sum + (Number(row.total_recibido) || 0), 0).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  label(key: string) { return key.replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase()); }
  format(value: any) { if (value === null || value === undefined) return '—'; if (typeof value === 'object') return JSON.stringify(value); return String(value); }

  private async initializeMap() {
    const container = this.visitMapElement?.nativeElement;
    if (!container) return;
    try {
      const L = await this.loadLeaflet();
      if (!container.isConnected) return;
      this.map = L.map(container, { scrollWheelZoom: true }).setView([9.7489, -83.7534], 7);
      this.markerLayer = L.featureGroup().addTo(this.map);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>' }).addTo(this.map);
      this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
      this.resizeObserver.observe(container);
      this.syncMapMarkers();
    } catch {
      this.mapLoadError.set('No se pudo cargar el mapa. Verifica tu conexión a Internet y vuelve a abrir esta página.');
    }
  }

  private loadLeaflet(): Promise<any> {
    if (window.L) return Promise.resolve(window.L);
    if (this.leafletPromise) return this.leafletPromise;
    this.leafletPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('vendor/leaflet/leaflet.js', document.baseURI).href;
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = 'anonymous';
      script.onload = () => window.L ? resolve(window.L) : reject(new Error('Leaflet no disponible'));
      script.onerror = () => reject(new Error('No se pudo descargar Leaflet'));
      document.head.appendChild(script);
    });
    return this.leafletPromise;
  }

  private syncMapMarkers() {
    if (!this.map || !this.markerLayer) return;
    const L = window.L;
    const icon = L.icon({
      iconUrl: new URL('vendor/leaflet/images/marker-icon.png', document.baseURI).href,
      iconRetinaUrl: new URL('vendor/leaflet/images/marker-icon-2x.png', document.baseURI).href,
      shadowUrl: new URL('vendor/leaflet/images/marker-shadow.png', document.baseURI).href,
      iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
    });
    this.markerLayer.clearLayers();
    const points = this.mapPoints();
    for (const point of points) {
      const lat = Number(point.latitud), lon = Number(point.longitud);
      const marker = L.marker([lat, lon], {icon});
      const popup = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = point.proyecto || `Proyecto ${point.proyecto_id}`;
      const details = document.createElement('div');
      details.textContent = `${this.formatDate(point.fecha_captura)} · ${lat.toFixed(6)}, ${lon.toFixed(6)}`;
      popup.append(title, details);
      marker.bindPopup(popup);
      marker.on('click', () => this.selectedMap.set(point));
      this.markerLayer.addLayer(marker);
    }
    if (points.length > 1) this.map.fitBounds(this.markerLayer.getBounds().pad(.18), { maxZoom: 15 });
    else if (points.length === 1) this.map.setView([Number(points[0].latitud), Number(points[0].longitud)], 14);
    else this.map.setView([9.7489, -83.7534], 7);
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  private formatDate(value: any) { const date = new Date(value); return Number.isNaN(date.getTime()) ? String(value || 'Fecha desconocida') : new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }

  export(endpoint: string) {
    const rows = this.data()[endpoint] || [];
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const quote = (value: any) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const csv = [keys.map(quote).join(','), ...rows.map(row => keys.map(key => quote(typeof row[key] === 'object' ? JSON.stringify(row[key]) : row[key])).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `reporte-${endpoint.split('/').pop()}.csv`; link.click(); URL.revokeObjectURL(url);
  }
}
