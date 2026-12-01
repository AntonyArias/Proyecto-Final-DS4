import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { apiError } from '../shared/errors';
import { FeedbackService } from '../shared/feedback.service';
interface ClientEvidence { id: number; uuid: string; mime?: string; nombre?: string; visita: any; }
@Component({
  standalone: true, imports: [DatePipe], template: `
  <section class="page-wrap"><header class="page-heading"><div><p class="eyebrow">PORTAL DEL CLIENTE</p><h1>Documentos y evidencias</h1><p class="muted">Descarga fotografías de campo y consulta las visitas de tus proyectos.</p></div><button class="button button-outline" (click)="load()">↻ Actualizar</button></header>
    @if(loading()){<article class="panel loading-line">Buscando documentos del servidor…</article>}
    <article class="panel documents-panel"><div class="panel-heading"><h2>Evidencias disponibles</h2><span class="status-pill">{{documents().length}}</span></div>@for(document of documents();track document.id){<div class="document-row"><span class="metric-icon soft-green">IMG</span><div class="record-main"><strong>{{document.nombre || ('Evidencia de visita '+document.visita.id)}}</strong><span>{{document.visita.proyecto || ('Proyecto '+document.visita.proyecto_id)}} · {{document.visita.fecha_captura | date:'medium'}}</span><small>{{document.visita.observaciones}}</small></div><button class="button button-outline" (click)="download(document)">⇩ Descargar</button></div>}@if(!documents().length&&!loading()){<div class="empty-state">No hay fotografías de campo disponibles para tus proyectos todavía.</div>}</article>
    <article class="panel visits-list"><div class="panel-heading"><h2>Visitas registradas</h2></div>@for(visit of visits();track visit.id){<div class="compact-record"><span class="metric-icon soft-blue">⌖</span><div class="record-main"><strong>{{visit.proyecto || ('Proyecto '+visit.proyecto_id)}}</strong><span>{{visit.fecha_captura | date:'medium'}}</span></div><span class="status-pill">{{(visit.evidencias || []).length}} evidencias</span></div>}</article>
  </section>
`})
export class ClientDocumentsComponent {
  private readonly api = inject(ApiService); private readonly feedback = inject(FeedbackService); documents = signal<ClientEvidence[]>([]); visits = signal<any[]>([]); loading = signal(false);
  constructor() { this.load(); }
  load() { this.loading.set(true); this.api.page<any>('visita', 0, 100).subscribe({ next: page => { const ids = (page.data || []).map((v: any) => v.id).filter(Boolean); if (!ids.length) { this.visits.set([]); this.documents.set([]); this.loading.set(false); return; } forkJoin(ids.map((id: number) => this.api.one<any>('visita', id))).subscribe({ next: responses => { const visits = responses.map(r => r.data || r); this.visits.set(visits); this.documents.set(visits.flatMap(visit => (visit.evidencias || []).map((e: any) => ({ ...e, visita: visit })))); this.loading.set(false); }, error: e => { this.loading.set(false); this.feedback.error(apiError(e), 'No se pudieron cargar las visitas'); } }); }, error: e => { this.loading.set(false); this.feedback.error(apiError(e), 'No se pudieron cargar los documentos'); } }); }
  download(evidence: ClientEvidence) { this.api.blob(`/evidencia/${evidence.id}`).subscribe({ next: blob => { const url = URL.createObjectURL(blob); const link = globalThis.document.createElement('a'); link.href = url; link.download = evidence.nombre || `evidencia-${evidence.id}`; link.click(); URL.revokeObjectURL(url); }, error: e => this.feedback.error(apiError(e), 'No se pudo descargar la evidencia') }); }
}
