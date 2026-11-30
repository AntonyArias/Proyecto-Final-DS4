import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, form, maxLength, minLength, pattern, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { apiError } from '../../shared/errors';
@Component({ standalone: true, imports: [FormField, FormRoot, RouterLink], template: `
  <main class="login-screen"><section class="login-card"><a class="brand login-brand" routerLink="/solicitar"><span class="brand-leaf">♧</span><span>Gestión<br/><b>Forestal</b></span></a><p class="eyebrow">CONSULTORA AMBIENTAL</p><h1>Bienvenido</h1><p class="muted">Inicia sesión para gestionar tus proyectos.</p>
    <form [formRoot]="loginForm"><label>Usuario<input [formField]="loginForm.username" autocomplete="username"/></label>@if(loginForm.username().touched() && loginForm.username().invalid()){<div class="field-error">{{loginForm.username().errors()[0]?.message}}</div>}<label>Contraseña<input [formField]="loginForm.password" type="password" autocomplete="current-password"/></label>@if(loginForm.password().touched() && loginForm.password().invalid()){<div class="field-error">{{loginForm.password().errors()[0]?.message}}</div>}
    @if(error()){<div class="alert error" role="alert">{{error()}}</div>}<button class="button button-primary button-wide" type="submit" [disabled]="loginForm().invalid() || loginForm().submitting()">{{loginForm().submitting() ? 'Ingresando…' : 'Iniciar sesión'}}</button></form>
    <a class="text-link login-request" routerLink="/solicitar">Solicitar una cotización</a></section><aside class="login-art"><div class="art-copy"><span class="eyebrow">GESTIÓN RESPONSABLE</span><h2>Cuidamos el bosque<br/>con datos y acción.</h2><p>Proyectos, campo y conservación en un solo lugar.</p></div></aside></main>
` })
export class LoginComponent {
  private readonly auth = inject(AuthService); private readonly router = inject(Router);
  credentials = signal({ username: '', password: '' }); error = signal('');
  loginForm = form(this.credentials, schema => {
    required(schema.username, { message: 'El usuario es obligatorio.' }); minLength(schema.username, 8, { message: 'El usuario debe tener al menos 8 caracteres.' }); maxLength(schema.username, 16, { message: 'El usuario admite hasta 16 caracteres.' }); pattern(schema.username, /^[a-z0-9]{8,16}$/, { message: 'Use solo letras minúsculas y números.' });
    required(schema.password, { message: 'La contraseña es obligatoria.' });
  }, { submission: { action: async () => {
    this.error.set('');
    try { await firstValueFrom(this.auth.login(this.credentials().username, this.credentials().password)); await this.router.navigateByUrl('/inicio'); }
    catch (e) { this.error.set(apiError(e)); }
  } } });
}
