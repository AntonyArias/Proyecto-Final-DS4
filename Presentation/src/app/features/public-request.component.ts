import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ThemeService } from '../core/theme.service';
import { apiError } from '../shared/errors';
import { FeedbackService } from '../shared/feedback.service';

interface PublicService {
  id: number;
  nombre: string;
  descripcion: string;
  introduccion: string;
  subservicios: string[];
  cierre: string;
}

@Component({
  standalone: true, imports: [FormsModule, RouterLink], template: `
  <main class="public-page"><header class="public-header"><a class="brand" routerLink="/login"><span class="brand-leaf"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M39 7C26 7 12 11 8 23c-2 7 2 14 9 15C30 41 38 25 39 7Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 42c8-11 15-18 25-26M17 30l-1-8m9-1 8 1" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Gestión<br/><b>Forestal</b></span></a><div class="public-header-actions"><button class="button button-outline public-theme-button" type="button" (click)="theme.toggle()" [attr.aria-label]="theme.isDark() ? 'Activar tema claro' : 'Activar tema oscuro'" [attr.title]="theme.isDark() ? 'Activar tema claro' : 'Activar tema oscuro'" [attr.aria-pressed]="theme.isDark()"><span aria-hidden="true">{{theme.isDark() ? '☀' : '☾'}}</span><span class="public-theme-label">{{theme.isDark() ? 'Claro' : 'Oscuro'}}</span></button><a class="button button-outline" routerLink="/login">Iniciar sesión</a></div></header>
    <section class="public-hero"><p class="eyebrow">CONSULTORA AMBIENTAL Y FORESTAL</p><h1>Soluciones para cuidar<br/>y restaurar el bosque.</h1><p>Cuéntanos sobre tu proyecto. Nuestro equipo revisará tu solicitud y te contactará con una propuesta.</p></section>
    <section class="public-grid"><article class="public-services"><p class="eyebrow">NUESTROS SERVICIOS</p><h2>Gestión con propósito</h2>@if(loading()){<p>Cargando catálogo…</p>}<div class="service-list">@for(service of services();track service.id){<article class="service-item" [class.is-expanded]="isServicePinned(service.id)" [class.hover-dismissed]="isHoverDismissed(service.id)" (mouseenter)="hoverService(service.id)" (mouseleave)="leaveService(service.id)"><button class="service-toggle" type="button" (click)="toggleService(service.id)" [attr.aria-expanded]="isServiceOpen(service.id)"><span class="metric-icon soft-green service-mark" aria-hidden="true">♧</span><span class="service-title">{{service.nombre}}</span><span class="service-chevron" aria-hidden="true">{{isServiceOpen(service.id) ? '⌃' : '⌄'}}</span></button><div class="service-details" [attr.aria-hidden]="isServiceOpen(service.id) ? null : 'true'"><p class="service-introduction">{{service.introduccion}}</p>@if(service.subservicios.length){<h4>Servicios</h4><ul class="service-offerings">@for(item of service.subservicios;track item){<li><span aria-hidden="true">✓</span>{{item}}</li>}</ul>}@if(service.cierre){<p class="service-closing">{{service.cierre}}</p>}</div></article>}</div></article>
    <article class="panel request-panel"><p class="eyebrow">EMPECEMOS</p><h2>Solicitar cotización</h2><form class="stack-form" (ngSubmit)="submit()"><label>Servicio<select name="servicio_id" [(ngModel)]="form.servicio_id" required><option value="">Selecciona un servicio</option>@for(service of services();track service.id){<option [ngValue]="service.id">{{service.nombre}}</option>}</select></label><label>Nombre completo<input name="nombre_completo" [(ngModel)]="form.nombre_completo" maxlength="150" required/></label><label>Correo electrónico<input type="email" name="email" [(ngModel)]="form.email" required/></label><label>Teléfono (opcional)<input name="telefono" [(ngModel)]="form.telefono" maxlength="30"/></label><label>Cuéntanos sobre el proyecto<textarea name="descripcion" [(ngModel)]="form.descripcion" required rows="4" maxlength="10000"></textarea></label><button class="button button-primary button-wide" [disabled]="saving()">{{saving()?'Enviando…':'Enviar solicitud'}}</button></form></article></section>
  </main>
` })
export class PublicRequestComponent {
  readonly theme = inject(ThemeService);
  private readonly api = inject(ApiService); private readonly feedback = inject(FeedbackService); services = signal<PublicService[]>([]); loading = signal(true); saving = signal(false);
  private readonly pinnedServices = signal<ReadonlySet<number>>(new Set());
  private readonly hoveredServiceId = signal<number | null>(null);
  private readonly hoverDismissedId = signal<number | null>(null);
  form: any = { servicio_id: '', nombre_completo: '', email: '', telefono: '', descripcion: '' };
  constructor() { this.api.get<any>('/public/servicio').subscribe({ next: r => { this.services.set((r.data || r || []).map((service: any) => this.toPublicService(service))); this.loading.set(false); }, error: e => { this.loading.set(false); this.feedback.error(apiError(e), 'No se pudo cargar el catálogo de servicios'); } }); }
  submit() { this.saving.set(true); this.api.post('/public/solicitud', { ...this.form, servicio_id: Number(this.form.servicio_id) }).subscribe({ next: () => { this.saving.set(false); this.form = { servicio_id: '', nombre_completo: '', email: '', telefono: '', descripcion: '' }; this.feedback.success('Solicitud recibida', 'El equipo revisará tu solicitud y se pondrá en contacto contigo.'); }, error: e => { this.saving.set(false); this.feedback.error(apiError(e), 'No se pudo enviar la solicitud'); } }); }

  isServicePinned(id: number) { return this.pinnedServices().has(id); }
  isHoverDismissed(id: number) { return this.hoverDismissedId() === id; }
  isServiceOpen(id: number) { return this.isServicePinned(id) || (this.hoveredServiceId() === id && !this.isHoverDismissed(id)); }
  hoverService(id: number) { this.hoveredServiceId.set(id); }
  leaveService(id: number) {
    if (this.hoveredServiceId() === id) this.hoveredServiceId.set(null);
    if (this.hoverDismissedId() === id) this.hoverDismissedId.set(null);
  }
  toggleService(id: number) {
    const pinned = new Set(this.pinnedServices());
    if (pinned.has(id)) {
      pinned.delete(id);
      this.pinnedServices.set(pinned);
      if (this.hoveredServiceId() === id) this.hoverDismissedId.set(id);
    } else {
      pinned.add(id);
      this.pinnedServices.set(pinned);
      this.hoverDismissedId.set(null);
    }
  }

  private toPublicService(service: any): PublicService {
    const descripcion = String(service.descripcion ?? '').trim();
    const sections = descripcion.split(/^Servicios:\s*$/im);
    if (sections.length < 2) return { ...service, descripcion, introduccion: descripcion, subservicios: [], cierre: '' };
    const [itemsText, ...closingParts] = sections.slice(1).join('Servicios:').split(/^Cierre:\s*$/im);
    const introduccion = sections[0].replace(/^Descripci[oó]n:\s*/i, '').trim();
    const subservicios = itemsText.split(/\r?\n/).map((line: string) => line.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
    return { ...service, descripcion, introduccion, subservicios, cierre: closingParts.join(' ').trim() };
  }
}
