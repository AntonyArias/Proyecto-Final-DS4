import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, email, form, maxLength, required } from '@angular/forms/signals';
import { EMPTY, expand, firstValueFrom, reduce } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { PageResult } from '../core/models';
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
  standalone: true, imports: [FormField, FormRoot, RouterLink], template: `
  <div class="public-page"><header class="public-header"><a class="brand" routerLink="/login"><span class="brand-leaf"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M39 7C26 7 12 11 8 23c-2 7 2 14 9 15C30 41 38 25 39 7Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 42c8-11 15-18 25-26M17 30l-1-8m9-1 8 1" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Gestión<br/><b>Forestal</b></span></a><div class="public-header-actions"><button class="button button-outline public-theme-button" type="button" (click)="theme.toggle()" [attr.aria-label]="theme.isDark() ? 'Activar tema claro' : 'Activar tema oscuro'" [attr.title]="theme.isDark() ? 'Activar tema claro' : 'Activar tema oscuro'" [attr.aria-pressed]="theme.isDark()"><span aria-hidden="true">{{theme.isDark() ? '☀' : '☾'}}</span><span class="public-theme-label">{{theme.isDark() ? 'Claro' : 'Oscuro'}}</span></button>@if(auth.loggedIn()){<a class="button button-outline" routerLink="/inicio">Mi portal</a>}@else{<a class="button button-outline" routerLink="/registro">Crear cuenta</a><a class="button button-outline" routerLink="/login">Iniciar sesión</a>}</div></header>
    <section class="public-hero"><p class="eyebrow">CONSULTORA AMBIENTAL Y FORESTAL</p><h1>Soluciones para cuidar<br/>y restaurar el bosque.</h1><p>Cuéntanos sobre tu proyecto. Nuestro equipo revisará tu solicitud y te contactará con una propuesta.</p></section>
    <section class="public-grid"><article class="public-services"><p class="eyebrow">NUESTROS SERVICIOS</p><h2>Gestión con propósito</h2>@if(loading()){<p>Cargando catálogo…</p>}<div class="service-list">@for(service of services();track service.id){<article class="service-item" [class.is-expanded]="isServicePinned(service.id)" [class.hover-dismissed]="isHoverDismissed(service.id)" (mouseenter)="hoverService(service.id)" (mouseleave)="leaveService(service.id)"><button class="service-toggle" type="button" (click)="toggleService(service.id)" [attr.aria-expanded]="isServiceOpen(service.id)"><span class="metric-icon soft-green service-mark" aria-hidden="true">♧</span><span class="service-title">{{service.nombre}}</span><span class="service-chevron" aria-hidden="true">{{isServiceOpen(service.id) ? '⌃' : '⌄'}}</span></button><div class="service-details" [attr.aria-hidden]="isServiceOpen(service.id) ? null : 'true'"><p class="service-introduction">{{service.introduccion}}</p>@if(service.subservicios.length){<h4>Servicios</h4><ul class="service-offerings">@for(item of service.subservicios;track item){<li><span aria-hidden="true">✓</span>{{item}}</li>}</ul>}@if(service.cierre){<p class="service-closing">{{service.cierre}}</p>}</div></article>}</div></article>
    <article class="panel request-panel"><p class="eyebrow">EMPECEMOS</p><h2>Solicitar cotización</h2>@if(isClient()){<p class="hint-banner">La solicitud quedará vinculada a tu cuenta. Puedes seguirla en <a routerLink="/cliente/solicitudes">Mis solicitudes</a>.</p>}@else{<p class="muted"><a routerLink="/registro">Crea tu cuenta</a> para consultar solicitudes y responder cotizaciones desde tu portal.</p>}<form class="stack-form" [formRoot]="requestForm"><label>Servicio<select [formField]="requestForm.servicio_id"><option value="">Selecciona un servicio</option>@for(service of services();track service.id){<option [value]="service.id">{{service.nombre}}</option>}</select></label>@if(!isClient()){<label>Nombre completo<input [formField]="requestForm.nombre_completo"/></label><label>Correo electrónico<input type="email" [formField]="requestForm.email"/></label><label>Teléfono (opcional)<input [formField]="requestForm.telefono"/></label>}<label>Cuéntanos sobre el proyecto<textarea [formField]="requestForm.descripcion" rows="4"></textarea></label><div aria-live="polite">@for(field of [requestForm.servicio_id, requestForm.nombre_completo, requestForm.email, requestForm.descripcion];track $index){@if(field().touched() && field().invalid()){<p class="field-error">{{field().errors()[0]?.message}}</p>}}</div><button class="button button-primary button-wide" [disabled]="requestForm().invalid() || requestForm().submitting()">{{requestForm().submitting()?'Enviando…':'Enviar solicitud'}}</button></form></article></section>
  </div>
` })
export class PublicRequestComponent {
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  isClient() { return this.auth.hasRole([3]); }
  private readonly api = inject(ApiService); private readonly feedback = inject(FeedbackService); services = signal<PublicService[]>([]); loading = signal(true);
  private readonly pinnedServices = signal<ReadonlySet<number>>(new Set());
  private readonly hoveredServiceId = signal<number | null>(null);
  private readonly hoverDismissedId = signal<number | null>(null);
  readonly model = signal({ servicio_id: '', nombre_completo: '', email: '', telefono: '', descripcion: '' });
  readonly requestForm = form(this.model, schema => {
    required(schema.servicio_id, { message: 'Seleccione un servicio.' });
    required(schema.nombre_completo, { when: () => !this.isClient(), message: 'Ingrese su nombre.' });
    maxLength(schema.nombre_completo, 150);
    required(schema.email, { when: () => !this.isClient(), message: 'Ingrese su correo.' });
    email(schema.email, { message: 'Ingrese un correo válido.' }); maxLength(schema.email, 150);
    maxLength(schema.telefono, 30);
    required(schema.descripcion, { message: 'Describa su proyecto.' }); maxLength(schema.descripcion, 10000);
  }, { submission: { action: async () => {
    const value = this.model();
    const body = this.isClient() ? { servicio_id: Number(value.servicio_id), descripcion: value.descripcion }
      : { ...value, servicio_id: Number(value.servicio_id) };
    try {
      await firstValueFrom(this.api.post(this.isClient() ? '/solicitud' : '/public/solicitud', body));
      this.requestForm().reset({ servicio_id: '', nombre_completo: '', email: '', telefono: '', descripcion: '' });
      this.feedback.success('Solicitud recibida', this.isClient() ? 'Tu solicitud está en Mis solicitudes. Recibirás la propuesta en Mis cotizaciones.' : 'El equipo revisará tu solicitud y se pondrá en contacto contigo.');
    } catch (error) { this.feedback.error(apiError(error), 'No se pudo enviar la solicitud'); }
  } } });
  constructor() {
    this.auth.ensureSession().subscribe();
    this.api.get<PageResult<PublicService>>('/public/servicio', { offset: 0, limit: 100 }).pipe(
      expand(page => page.pagination.offset + page.pagination.limit < page.pagination.total
        ? this.api.get<PageResult<PublicService>>('/public/servicio', { offset: page.pagination.offset + page.pagination.limit, limit: 100 }) : EMPTY),
      reduce((all, page) => all.concat(page.data), [] as PublicService[])
    ).subscribe({ next: services => { this.services.set(services.map(service => this.toPublicService(service))); this.loading.set(false); },
      error: error => { this.loading.set(false); this.feedback.error(apiError(error), 'No se pudo cargar el catálogo de servicios'); } });
  }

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
