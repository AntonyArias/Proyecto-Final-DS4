import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({standalone:true,imports:[RouterLink],template:`<section class="page-wrap error-page"><div class="error-illustration">403</div><p class="eyebrow">ACCESO RESTRINGIDO</p><h1>No tienes permiso para ver esta página</h1><p class="muted">Tu sesión permanece activa. Vuelve al panel correspondiente a tu perfil.</p><a class="button button-primary" routerLink="/inicio">Volver al inicio</a></section>`})
export class ErrorComponent {}
