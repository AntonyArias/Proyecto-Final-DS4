import { Component, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { forkJoin, of, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { ApiService } from '../core/api.service';
import { apiError } from '../shared/errors';
import { FeedbackService } from '../shared/feedback.service';
interface ClientEvidence { id: number; uuid: string; mime?: string; nombre?: string; visita: any; }
interface PreviewImage { url: string; name: string; }
@Component({
  standalone: true, imports: [DatePipe, A11yModule], template: `
  <section class="page-wrap"><header class="page-heading"><div><p class="eyebrow">PORTAL DEL CLIENTE</p><h1>Documentos y evidencias</h1><p class="muted">Descarga fotografías de campo y consulta las visitas de tus proyectos.</p></div><button class="button button-outline" (click)="load()">↻ Actualizar</button></header>
    @if(loading()){<article class="panel loading-line">Buscando documentos del servidor…</article>}
    <article class="panel documents-panel"><div class="panel-heading"><div><h2>Evidencias disponibles</h2><p class="muted">Fotografías de las visitas de esta página. Usa la paginación para consultar visitas anteriores.</p></div><span class="status-pill">{{documents().length}}</span></div>@for(document of documents();track document.id){<div class="document-row"><span class="metric-icon soft-green">IMG</span><div class="record-main"><strong>{{document.nombre || ('Evidencia de visita '+document.visita.id)}}</strong><span>{{document.visita.proyecto || ('Proyecto '+document.visita.proyecto_id)}} · {{document.visita.fecha_captura | date:'medium'}}</span><small>{{document.visita.observaciones}}</small></div><div class="document-actions"><button class="button button-outline" type="button" (click)="previewEvidence(document)" [disabled]="previewLoadingId() !== null">{{previewLoadingId() === document.id ? 'Cargando…' : 'Vista previa'}}</button><button class="button button-outline" type="button" (click)="download(document)">⇩ Descargar</button></div></div>}@if(!documents().length&&!loading()){<div class="empty-state">No hay fotografías en las visitas de esta página.</div>}</article>
    <article class="panel visits-list"><div class="panel-heading"><h2>Visitas registradas</h2></div>@for(visit of visits();track visit.id){<div class="compact-record"><span class="metric-icon soft-blue">⌖</span><div class="record-main"><strong>{{visit.proyecto || ('Proyecto '+visit.proyecto_id)}}</strong><span>{{visit.fecha_captura | date:'medium'}}</span></div><span class="status-pill">{{(visit.evidencias || []).length}} evidencias</span></div>}</article>
    <footer class="pagination" aria-label="Paginación de visitas y evidencias"><span>{{total()}} visitas · mostrando {{visits().length}}</span><div><button class="button button-outline" (click)="changePage(-1)" [disabled]="loading() || offset()===0">Anterior</button><button class="button button-outline" (click)="changePage(1)" [disabled]="loading() || offset()+pageSize>=total()">Siguiente</button></div></footer>
  </section>
  @if(previewImage(); as image){<div class="modal-backdrop image-preview-backdrop" (click)="closePreview()"><section class="image-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="image-preview-title" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (click)="$event.stopPropagation()"><div class="panel-heading image-preview-heading"><div><p class="eyebrow">VISTA PREVIA</p><h2 id="image-preview-title">{{image.name}}</h2></div><button class="icon-button" type="button" aria-label="Cerrar vista previa" (click)="closePreview()">×</button></div><img class="image-preview-image" [src]="image.url" [alt]="'Vista previa de '+image.name"/></section></div>}
`})
export class ClientDocumentsComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly pageSize = 20; readonly offset = signal(0); readonly total = signal(0);
  private readonly api = inject(ApiService); private readonly feedback = inject(FeedbackService); documents = signal<ClientEvidence[]>([]); visits = signal<any[]>([]); loading = signal(false);
  previewImage = signal<PreviewImage | null>(null); previewLoadingId = signal<number | null>(null);
  private previewObjectUrl: string | null = null;
  constructor() { this.destroyRef.onDestroy(() => this.closePreview()); this.load(); }
  @HostListener('document:keydown.escape') onEscape() { if (this.previewImage()) this.closePreview(); }
  changePage(direction: number) {
    if (this.loading()) return;
    const next = this.offset() + direction * this.pageSize;
    if (next < 0 || next >= this.total()) return;
    this.offset.set(next); this.load();
  }
  load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.api.page<any>('visita', this.offset(), this.pageSize).pipe(
      switchMap(page => {
        this.total.set(page.pagination.total);
        const ids: number[] = (page.data || []).map((visit: any) => visit.id);
        return ids.length ? forkJoin(ids.map(id => this.api.one<any>('visita', id))) : of([]);
      }), takeUntilDestroyed(this.destroyRef)
    ).subscribe({next: responses => {
      const visits = responses.map(response => response.data);
      this.visits.set(visits);
      this.documents.set(visits.flatMap(visit => (visit.evidencias || []).map((evidence: any) => ({...evidence, visita: visit}))));
      this.loading.set(false);
    }, error: error => {this.loading.set(false); this.visits.set([]); this.documents.set([]); this.feedback.error(apiError(error), 'No se pudieron cargar los documentos');}});
  }
  previewEvidence(evidence: ClientEvidence) {
    if (this.previewLoadingId() !== null) return;
    this.previewLoadingId.set(evidence.id);
    this.api.blob(`/evidencia/${evidence.id}`).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: blob => {
        this.closePreview();
        const url = URL.createObjectURL(blob);
        this.previewObjectUrl = url;
        this.previewImage.set({ url, name: evidence.nombre || `Evidencia de visita ${evidence.visita.id}` });
        this.previewLoadingId.set(null);
      },
      error: error => {
        this.previewLoadingId.set(null);
        this.feedback.error(apiError(error), 'No se pudo cargar la vista previa');
      }
    });
  }
  closePreview() {
    if (this.previewObjectUrl) URL.revokeObjectURL(this.previewObjectUrl);
    this.previewObjectUrl = null;
    this.previewImage.set(null);
  }
  download(evidence: ClientEvidence) { this.api.blob(`/evidencia/${evidence.id}`).subscribe({ next: blob => { const url = URL.createObjectURL(blob); const link = globalThis.document.createElement('a'); link.href = url; link.download = evidence.nombre || `evidencia-${evidence.id}`; link.click(); URL.revokeObjectURL(url); }, error: e => this.feedback.error(apiError(e), 'No se pudo descargar la evidencia') }); }
}
