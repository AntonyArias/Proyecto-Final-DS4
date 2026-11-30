import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { apiError } from '../shared/errors';
@Component({ standalone: true, imports: [FormsModule, RouterLink], template: `
  <main class="public-page"><header class="public-header"><a class="brand" routerLink="/login"><span class="brand-leaf">♧</span><span>Gestión<br/><b>Forestal</b></span></a><a class="button button-outline" routerLink="/login">Iniciar sesión</a></header>
    <section class="public-hero"><p class="eyebrow">CONSULTORA AMBIENTAL Y FORESTAL</p><h1>Soluciones para cuidar<br/>y restaurar el bosque.</h1><p>Cuéntanos sobre tu proyecto. Nuestro equipo revisará tu solicitud y te contactará con una propuesta.</p></section>
    <section class="public-grid"><article><p class="eyebrow">NUESTROS SERVICIOS</p><h2>Gestión con propósito</h2>@if(loading()){<p>Cargando catálogo…</p>}@if(error()){<div class="alert error">{{error()}}</div>}<div class="service-list">@for(service of services();track service['id']){<div class="service-item"><span class="metric-icon soft-green">♧</span><div><h3>{{service['nombre']}}</h3><p>{{service['descripcion']}}</p></div></div>}</div></article>
    <article class="panel request-panel"><p class="eyebrow">EMPECEMOS</p><h2>Solicitar cotización</h2>@if(sent()){<div class="alert success">Recibimos tu solicitud. El equipo se pondrá en contacto contigo.</div>}@else{<form class="stack-form" (ngSubmit)="submit()"><label>Servicio<select name="servicio_id" [(ngModel)]="form.servicio_id" required><option value="">Selecciona un servicio</option>@for(service of services();track service['id']){<option [ngValue]="service['id']">{{service['nombre']}}</option>}</select></label><label>Nombre completo<input name="nombre_completo" [(ngModel)]="form.nombre_completo" maxlength="150" required/></label><label>Correo electrónico<input type="email" name="email" [(ngModel)]="form.email" required/></label><label>Teléfono (opcional)<input name="telefono" [(ngModel)]="form.telefono" maxlength="30"/></label><label>Cuéntanos sobre el proyecto<textarea name="descripcion" [(ngModel)]="form.descripcion" required rows="4" maxlength="10000"></textarea></label>@if(error()){<div class="alert error">{{error()}}</div>}<button class="button button-primary button-wide" [disabled]="saving()">{{saving()?'Enviando…':'Enviar solicitud'}}</button></form>}</article></section>
  </main>
` })
export class PublicRequestComponent {
  private readonly api=inject(ApiService); services=signal<any[]>([]); loading=signal(true); saving=signal(false); sent=signal(false); error=signal('');
  form: any={servicio_id:'',nombre_completo:'',email:'',telefono:'',descripcion:''};
  constructor(){this.api.get<any>('/public/servicio').subscribe({next:r=>{this.services.set(r.data||r);this.loading.set(false);},error:e=>{this.error.set(apiError(e));this.loading.set(false);}});}
  submit(){this.saving.set(true);this.error.set('');this.api.post('/public/solicitud',{...this.form,servicio_id:Number(this.form.servicio_id)}).subscribe({next:()=>{this.saving.set(false);this.sent.set(true);},error:e=>{this.saving.set(false);this.error.set(apiError(e));}});}
}
