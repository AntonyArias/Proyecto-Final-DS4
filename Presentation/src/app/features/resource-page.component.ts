import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, expand, forkJoin, reduce } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { EntityDefinition, EntityKey, FieldDefinition, PageResult, RelationSource } from '../core/models';
import { ENTITIES } from '../core/entities';
import { apiError } from '../shared/errors';
import { FeedbackService } from '../shared/feedback.service';

@Component({
  standalone: true, imports: [CommonModule, FormsModule], template: `
  <section class="page-wrap"><header class="page-heading"><div><p class="eyebrow">{{entity()?.title | uppercase}}</p><h1>{{entity()?.title}}</h1><p class="muted">Consulta y gestiona la información sincronizada con el sistema.</p></div>
        @if(canCreate()){<button class="button button-primary" (click)="startCreate()">＋ Nuevo {{entity()?.singular}}</button>}</header>
    <div class="toolbar"><label class="search-box"><span>⌕</span><input [(ngModel)]="search" (keyup.enter)="load()" [placeholder]="searchHint()" aria-label="Filtrar registros"/></label><button class="button button-outline" (click)="load()">Filtrar</button><button class="button button-ghost" (click)="search='';load()">Limpiar</button></div>
    @if(entity()?.key==='cotizacion' && canMutate()){<div class="hint-banner">Flujo comercial: prepara la cotización, envíala al cliente y apruébala para crear su proyecto.</div>}
    @if(entity()?.key==='proyecto'){<div class="hint-banner">Los proyectos se crean al aprobar una cotización. Los permisos y el alcance de cada fila los determina el servidor.</div>}
    <article class="panel table-panel"><div class="table-scroll"><table><thead><tr>@for(col of columns();track col){<th>{{labelFor(col)}}</th>}<th>Acciones</th></tr></thead><tbody>
      @for(row of rows();track row['id']){<tr>@for(col of columns();track col){<td><span [class.status-pill]="col==='estado'">{{formatCell(row[col],col)}}</span></td>}<td><div class="row-actions">
        <button class="icon-button" title="Ver detalle" (click)="inspect(row)">◉</button>
        @if(canEdit()){<button class="icon-button" title="Editar" (click)="startEdit(row)">✎</button>}
        @if(canMutate() && entity()?.key==='cotizacion'){<button class="text-action" (click)="changeQuote(row,'Enviada')">Enviar</button>@if(row['estado']==='Enviada'){<button class="text-action" (click)="changeQuote(row,'Aprobada')">Aprobar</button><button class="text-action danger-text" (click)="changeQuote(row,'Rechazada')">Rechazar</button>}}
        @if(canMutate() && entity()?.key==='proyecto'){<button class="text-action" (click)="assignTech(row)">Asignar técnico</button>@if(row['estado']==='Aprobada'){<button class="text-action" (click)="changeProjectState(row,'En campo')">Iniciar campo</button>}@if(row['estado']==='En campo'){<button class="text-action" (click)="changeProjectState(row,'Informe entregado')">Entregar informe</button>}@if(row['estado']==='Informe entregado'){<button class="text-action" (click)="changeProjectState(row,'Facturada')">Facturar</button>}}
        @if(canMutate() && entity()?.key==='pago' && row['estado']==='Recibido'){<button class="text-action danger-text" (click)="remove(row)">Anular</button>}
        @if(canDelete() && entity()?.key!=='pago'){<button class="icon-button danger-text" title="Eliminar" (click)="remove(row)">×</button>}
      </div></td></tr>}
      @if(!rows().length && !loading()){<tr><td [attr.colspan]="columns().length+1"><div class="empty-state">No se encontraron registros.</div></td></tr>}
    </tbody></table></div>
    <footer class="pagination"><span>{{total()}} registros · mostrando {{rows().length}} desde {{offset()+1}}</span><div><button class="button button-outline" (click)="previous()" [disabled]="offset()===0 || loading()">← Anterior</button><button class="button button-outline" (click)="next()" [disabled]="offset()+limit()>=total() || loading()">Siguiente →</button></div></footer>
    @if(loading()){<div class="loading-line">Cargando datos…</div>}</article>
    @if(editorOpen()){<div class="modal-backdrop" (click)="closeEditor()"><section class="modal-card" (click)="$event.stopPropagation()"><div class="panel-heading"><div><p class="eyebrow">{{editing()?'ACTUALIZAR':'NUEVO REGISTRO'}}</p><h2>{{editing()?'Editar':'Crear'}} {{entity()?.singular}}</h2></div><div class="modal-heading-actions">@if(entity()?.key==='cotizacion'){<button class="button button-outline" type="button" (click)="refreshRelationOptions()" [disabled]="relationOptionsLoading()">↻ Actualizar opciones</button>}<button class="icon-button" (click)="closeEditor()" aria-label="Cerrar">×</button></div></div>
      <form id="editorForm" class="form-grid" (ngSubmit)="save()">@for(field of entity()?.fields || [];track field.key){@if(!editing() || field.key!=='password'){<label [class.span-two]="field.type==='textarea'">{{field.label}}@if(field.type==='textarea'){<textarea [(ngModel)]="form[field.key]" [name]="field.key" [required]="field.required || false" rows="3"></textarea>}@else if(field.optionSource){<select [(ngModel)]="form[field.key]" [name]="field.key" [required]="field.required || false"><option [ngValue]="null">{{relationPlaceholder(field)}}</option>@for(option of optionsFor(field);track option.value){<option [ngValue]="option.value" [disabled]="option.disabled || false">{{option.label}}</option>}</select>}@else if(field.type==='select'){<select [(ngModel)]="form[field.key]" [name]="field.key" [required]="field.required || false"><option value="">Seleccione…</option>@for(opt of field.options || [];track opt.value){<option [ngValue]="opt.value">{{opt.label}}</option>}</select>}@else if(field.type==='checkbox'){<input class="checkbox-input" type="checkbox" [(ngModel)]="form[field.key]" [name]="field.key"/>}@else{<input [type]="field.type || 'text'" [(ngModel)]="form[field.key]" [name]="field.key" [required]="(field.required && (!editing() || field.key!=='password')) || false" [min]="field.type==='number' ? '0.01' : null" [step]="field.key==='monto' ? '0.01' : 'any'" [placeholder]="field.placeholder || ''"/>}</label>}}</form>
      <div class="modal-actions"><button class="button button-outline" type="button" (click)="closeEditor()">Cancelar</button><button class="button button-primary" form="editorForm" type="submit" [disabled]="saving() || relationOptionsLoading()">{{saving()?'Guardando…':relationOptionsLoading()?'Cargando opciones…':'Guardar'}}</button></div>
    </section></div>}
    @if(detail()){<div class="modal-backdrop" (click)="detail.set(null)"><section class="modal-card" (click)="$event.stopPropagation()"><div class="panel-heading"><h2>Detalle</h2><button class="icon-button" (click)="detail.set(null)">×</button></div><dl class="detail-grid">@for(item of detailEntries();track item[0]){<div><dt>{{labelFor(item[0])}}</dt><dd>{{formatCell(item[1])}}</dd></div>}</dl></section></div>}
  </section>
` })
export class ResourcePageComponent {
  private readonly route = inject(ActivatedRoute); private readonly api = inject(ApiService); private readonly auth = inject(AuthService); private readonly feedback = inject(FeedbackService);
  entity = signal<EntityDefinition | null>(null); rows = signal<any[]>([]); total = signal(0); offset = signal(0); limit = signal(20); loading = signal(false); saving = signal(false); relationOptionsLoading = signal(false); relationOptions = signal<Record<string, { label: string; value: number; disabled?: boolean }[]>>({});
  search = ''; form: Record<string, any> = {}; editorOpen = signal(false); editing = signal<any | null>(null); detail = signal<any | null>(null);
  constructor() { this.route.data.subscribe(data => { this.entity.set(ENTITIES[data['entity'] as string] || null); this.offset.set(0); this.load(); }); }
  columns() { const key = this.entity()?.key; const map: Record<string, string[]> = { usuario: ['id', 'username', 'nombre_completo', 'email', 'rol_id', 'activo'], cliente: ['id', 'cedula', 'nombre_completo', 'email', 'telefono', 'activo'], servicio: ['id', 'nombre', 'descripcion', 'activo'], solicitud: ['id', 'nombre_completo', 'email', 'servicio_id', 'descripcion', 'created_at'], cotizacion: ['id', 'cliente_id', 'servicio_id', 'monto', 'moneda', 'estado'], proyecto: ['id', 'nombre', 'cliente_id', 'estado'], pago: ['id', 'proyecto_id', 'tipo', 'monto', 'estado', 'fecha_pago'], visita: ['id', 'proyecto_id', 'fecha_captura', 'observaciones', 'latitud', 'longitud'] }; return map[key || ''] || ['id']; }
  labelFor(key: string) { const labels: Record<string, string> = { id: 'ID', username: 'Usuario', nombre_completo: 'Nombre', nombre: 'Nombre', email: 'Correo', rol_id: 'Rol', activo: 'Activo', cedula: 'Cédula', telefono: 'Teléfono', servicio_id: 'Servicio', proyecto_id: 'Proyecto', cliente_id: 'Cliente', monto: 'Monto', moneda: 'Moneda', estado: 'Estado', tipo: 'Hito', fecha_pago: 'Fecha de pago', fecha_captura: 'Fecha de visita', descripcion: 'Descripción', observaciones: 'Observaciones', latitud: 'Latitud', longitud: 'Longitud', created_at: 'Fecha de solicitud' }; return labels[key] || key.replaceAll('_', ' '); }
  canMutate() { return this.auth.hasRole([1]); }
  canCreate() { return this.canMutate() && !!this.entity()?.canCreate; }
  canEdit() { return this.canMutate() && !!this.entity()?.canEdit; }
  canDelete() { return this.canMutate() && !!this.entity()?.canDelete; }
  searchHint() { const key = this.entity()?.key; return key === 'usuario' ? 'Nombre de usuario' : key === 'cliente' ? 'Nombre o cédula' : key === 'servicio' ? 'Nombre de servicio' : key === 'proyecto' ? 'Nombre del proyecto' : key === 'visita' ? 'ID del proyecto' : key === 'pago' ? 'Tipo (Anticipo/Final) o estado' : key === 'cotizacion' || key === 'solicitud' ? 'Estado del registro' : 'Filtrar'; }
  filterParams(): Record<string, string | number | null> { const key = this.entity()?.key; const value = this.search.trim(); if (!value) return {}; if (key === 'cliente') return /^\d+$/.test(value) ? { cedula: value } : { nombre: value }; if (['usuario', 'servicio', 'proyecto'].includes(key || '')) return { nombre: value }; if (key === 'visita') return /^\d+$/.test(value) ? { proyecto_id: Number(value) } : {}; if (key === 'pago') return ['Anticipo', 'Final'].includes(value) ? { tipo: value } : ['Pendiente', 'Recibido'].includes(value) ? { estado: value } : {}; if (key === 'cotizacion' || key === 'solicitud') return { estado: value }; return {}; }
  load() { const e = this.entity(); if (!e) return; this.loading.set(true); this.api.page<any>(e.key, this.offset(), this.limit(), this.filterParams()).subscribe({ next: result => { this.rows.set(result.data || []); this.total.set(result.pagination?.total ?? result.data?.length ?? 0); this.loading.set(false); }, error: err => { this.loading.set(false); this.feedback.error(apiError(err), `No se pudieron cargar ${e.title.toLowerCase()}`); } }); }
  previous() { this.offset.set(Math.max(0, this.offset() - this.limit())); this.load(); }
  next() { this.offset.set(this.offset() + this.limit()); this.load(); }
  formatCell(value: any, key?: string) { if (value === null || value === undefined || value === '') return '—'; if (typeof value === 'boolean') return value ? 'Sí' : 'No'; if (key === 'rol_id') return Number(value) === 1 ? 'Administrador' : Number(value) === 2 ? 'Técnico' : 'Cliente'; if (typeof value === 'object') return JSON.stringify(value); return String(value); }
  startCreate() { this.editing.set(null); this.form = {}; this.entity()?.fields.forEach(field => { if (field.type === 'checkbox') this.form[field.key] = true; if (field.key === 'moneda') this.form[field.key] = 'CRC'; if (field.key === 'estado') this.form[field.key] = 'Pendiente'; if (field.key === 'fecha_pago') this.form[field.key] = new Date().toISOString().slice(0, 16); }); this.editorOpen.set(true); this.loadRelationOptions(); }
  startEdit(row: any) { this.editing.set(row); this.form = { ...row }; this.entity()?.fields.filter(field => field.optionSource).forEach(field => { if (this.form[field.key] !== null && this.form[field.key] !== undefined && this.form[field.key] !== '') this.form[field.key] = Number(this.form[field.key]); }); if (this.form['fecha_pago']) this.form['fecha_pago'] = new Date(this.form['fecha_pago']).toISOString().slice(0, 16); this.editorOpen.set(true); this.loadRelationOptions(); }
  closeEditor() { this.editorOpen.set(false); this.editing.set(null); }
  refreshRelationOptions() { this.loadRelationOptions(); }
  optionsFor(field: FieldDefinition) { return field.optionSource ? this.relationOptions()[field.optionSource] || [] : []; }
  relationPlaceholder(field: FieldDefinition) {
    if (this.relationOptionsLoading()) return 'Cargando opciones…';
    const options = this.optionsFor(field);
    if (field.key === 'solicitud_id') return options.length ? 'Sin vincular solicitud' : 'Sin solicitudes disponibles';
    return options.some(option => !option.disabled) ? 'Seleccione…' : `No hay ${field.optionSource === 'cliente' ? 'clientes' : 'servicios'} activos`;
  }
  private loadRelationOptions() {
    const sources = [...new Set((this.entity()?.fields || []).flatMap(field => field.optionSource ? [field.optionSource] : []))];
    if (!sources.length) { this.relationOptionsLoading.set(false); return; }
    this.relationOptions.set({});
    this.relationOptionsLoading.set(true);
    forkJoin(sources.map(source => this.loadAll(source))).subscribe({
      next: records => {
        const options: Record<string, { label: string; value: number; disabled?: boolean }[]> = {};
        const serviceNames = new Map<number, string>();
        const serviceIndex = sources.indexOf('servicio');
        if (serviceIndex >= 0) records[serviceIndex].filter(record => record['activo'] === true).forEach(record => serviceNames.set(Number(record['id']), record['nombre']));
        sources.forEach((source, index) => {
          const availableRecords = source === 'solicitud'
            ? records[index].filter(record => serviceNames.has(Number(record['servicio_id'])))
            : records[index];
          options[source] = availableRecords.map(record => ({
            value: Number(record['id']),
            disabled: source !== 'solicitud' && record['activo'] !== true,
            label: source === 'cliente'
              ? `${record['nombre_completo'] || `Cliente #${record['id']}`} · ID ${record['id']}${record['activo'] === true ? '' : ' · INACTIVO'}`
              : source === 'servicio'
                ? `${record['nombre'] || `Servicio #${record['id']}`} · ID ${record['id']}${record['activo'] === true ? '' : ' · INACTIVO'}`
                : `Solicitud #${record['id']} · ${record['nombre_completo'] || record['email'] || 'Sin nombre'} · ${serviceNames.get(Number(record['servicio_id'])) || `Servicio #${record['servicio_id']}`}`
          }));
        });
        this.relationOptions.set(options);
        this.relationOptionsLoading.set(false);
      },
      error: err => {
        this.relationOptionsLoading.set(false);
        this.feedback.error(apiError(err), 'No se pudieron cargar las opciones de la cotización');
      }
    });
  }
  private loadAll(source: RelationSource) {
    return this.api.page<any>(source, 0, 100).pipe(
      expand(page => page.pagination.offset + page.pagination.limit < page.pagination.total
        ? this.api.page<any>(source, page.pagination.offset + page.pagination.limit, 100)
        : EMPTY),
      reduce((records, page) => records.concat(page.data || []), [] as any[])
    );
  }
  save() {
    const entity = this.entity(); if (!entity || !this.canMutate()) return; this.saving.set(true); const body = { ...this.form }; delete body['id']; delete body['created_at']; delete body['updated_at']; delete body['password_hash']; if (body['fecha_pago']) body['fecha_pago'] = new Date(body['fecha_pago']).toISOString(); if (body['monto'] !== undefined) body['monto'] = String(body['monto']); if (body['usuario_id'] === '' || body['usuario_id'] === undefined) body['usuario_id'] = null; entity.fields.filter(field => field.optionSource).forEach(field => { if (body[field.key] === '' || body[field.key] === undefined || body[field.key] === null) { if (!field.required) delete body[field.key]; } else body[field.key] = Number(body[field.key]); }); const current = this.editing();
    const request = current ? this.api.put(`/${entity.key}/${current.id}`, body) : this.api.post(`/${entity.key}`, body);
    request.subscribe({ next: () => { this.saving.set(false); this.closeEditor(); this.feedback.success('Cambios guardados', `${entity.singular} guardado correctamente.`); this.load(); }, error: err => { this.saving.set(false); this.feedback.error(apiError(err), `No se pudo guardar ${entity.singular}`); } });
  }
  async remove(row: any) { const entity = this.entity(); if (!entity || !await this.feedback.confirm('Confirmar operación', '¿Deseas anular o eliminar este registro?')) return; this.api.delete(`/${entity.key}/${row.id}`).subscribe({ next: () => { this.feedback.success('Operación completada', `${entity.singular} actualizado correctamente.`); this.load(); }, error: err => this.feedback.error(apiError(err), `No se pudo actualizar ${entity.singular}`) }); }
  inspect(row: any) { this.detail.set(row); }
  detailEntries() { return Object.entries(this.detail() || {}); }
  async changeQuote(row: any, estado: string) { if (!await this.feedback.confirm('Confirmar cambio', `¿Cambiar la cotización a «${estado}»?`)) return; this.api.post(`/cotizacion/${row.id}/estado`, { estado }).subscribe({ next: () => { this.feedback.success('Cotización actualizada', `Cotización ${estado.toLowerCase()}.`); this.load(); }, error: err => this.feedback.error(apiError(err), 'No se pudo actualizar la cotización') }); }
  async changeProjectState(row: any, estado: string) { const body: Record<string, string> = { estado }; if (estado === 'Informe entregado') { const ref = await this.feedback.prompt('Referencia del informe', 'Ingresa la referencia del informe.', { placeholder: 'Referencia' }); if (!ref) return; body['informe_referencia'] = ref; } if (estado === 'Facturada') { const ref = await this.feedback.prompt('Referencia de la factura', 'Ingresa la referencia de la factura.', { placeholder: 'Referencia' }); if (!ref) return; body['factura_referencia'] = ref; } if (!await this.feedback.confirm('Avanzar proyecto', `¿Avanzar el proyecto a «${estado}»?`)) return; this.api.post(`/proyecto/${row.id}/estado`, body).subscribe({ next: () => { this.feedback.success('Proyecto actualizado', `Proyecto actualizado a «${estado}».`); this.load(); }, error: err => this.feedback.error(apiError(err), 'No se pudo actualizar el proyecto') }); }
  async assignTech(row: any) { const technicianId = await this.feedback.prompt('Asignar técnico', 'Ingresa el ID del usuario técnico que deseas asignar.', { inputMode: 'numeric', placeholder: 'ID del técnico' }); if (technicianId === null) return; if (!/^\d+$/.test(technicianId) || Number(technicianId) < 1) { this.feedback.error('Ingresa un ID numérico válido.', 'ID de técnico no válido'); return; } this.api.post(`/proyecto/${row.id}/tecnico`, { tecnico_id: Number(technicianId) }).subscribe({ next: () => { this.feedback.success('Técnico asignado', 'El proyecto se actualizó correctamente.'); this.load(); }, error: err => this.feedback.error(apiError(err), 'No se pudo asignar el técnico') }); }
}
