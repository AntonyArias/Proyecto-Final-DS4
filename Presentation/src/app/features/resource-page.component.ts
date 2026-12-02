import { Component, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FieldTree, FormField, FormRoot, applyEach, form, required, validate } from '@angular/forms/signals';
import { A11yModule } from '@angular/cdk/a11y';
import { ActivatedRoute, Router } from '@angular/router';
import { EMPTY, expand, firstValueFrom, forkJoin, reduce } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { EntityDefinition, EntityKey, FieldDefinition, PageResult, RelationSource } from '../core/models';
import { ENTITIES } from '../core/entities';
import { toLocalDateTime } from '../shared/dates';
import { apiError } from '../shared/errors';
import { FeedbackService } from '../shared/feedback.service';

@Component({
  standalone: true, imports: [CommonModule, FormField, FormRoot, A11yModule], template: `
  <section class="page-wrap"><header class="page-heading"><div><p class="eyebrow">{{entity()?.title | uppercase}}</p><h1>{{entity()?.title}}</h1><p class="muted">Consulta y gestiona la información sincronizada con el sistema.</p></div>
        @if(canCreate()){<button class="button button-primary" (click)="startCreate()">＋ {{entity()?.key==='proyecto' ? (isClient() ? 'Aceptar cotización y crear proyecto' : 'Desde cotización aceptada') : 'Nuevo ' + entity()?.singular}}</button>}</header>
    <div class="toolbar"><label class="search-box"><span>⌕</span><input [formField]="searchForm.query" (keyup.enter)="filter()" [placeholder]="searchHint()" aria-label="Filtrar registros"/></label><button class="button button-outline" (click)="filter()">Filtrar</button><button class="button button-ghost" (click)="clearSearch()">Limpiar</button></div>
    @if(entity()?.key==='cotizacion' && canMutate()){<div class="hint-banner">Prepara la cotización y envíala. El cliente destinatario la acepta o rechaza desde su portal.</div>}
    @if(entity()?.key==='cotizacion' && isClient()){<div class="hint-banner">Revisa el detalle de la propuesta antes de aceptarla. Al aceptar se creará tu proyecto.</div>}
    @if(entity()?.key==='solicitud' && isClient()){<div class="hint-banner">Aquí puedes consultar tus solicitudes. La respuesta aparecerá en Mis cotizaciones cuando la consultora la envíe.</div>}
    @if(entity()?.key==='proyecto'){<div class="hint-banner">Los proyectos se crean al aprobar una cotización. Los permisos y el alcance de cada fila los determina el servidor.</div>}
    <article class="panel table-panel"><div class="table-scroll"><table><thead><tr>@for(col of columns();track col){<th>{{labelFor(col)}}</th>}<th>Acciones</th></tr></thead><tbody>
      @for(row of rows();track row['id']){<tr>@for(col of columns();track col){<td><span [class.status-pill]="col==='estado'">{{formatCell(row[col],col)}}</span></td>}<td><div class="row-actions">
        <button class="icon-button" aria-label="Ver detalle" title="Ver detalle" (click)="inspect(row)">◉</button>
        @if(canEditRow(row)){<button class="icon-button" aria-label="Editar" title="Editar" (click)="startEdit(row)">✎</button>}
        @if(canMutate() && entity()?.key==='solicitud' && row['estado']!=='Cancelada'){<button class="text-action" (click)="quoteRequest(row)">Preparar cotización</button>}@if(canMutate() && entity()?.key==='cotizacion' && row['estado']==='Cotizacion'){<button class="text-action" (click)="changeQuote(row,'Enviada')">Enviar al cliente</button>}@if(isClient() && entity()?.key==='cotizacion' && row['estado']==='Enviada'){<button class="text-action" (click)="changeQuote(row,'Aprobada')">Aceptar cotización</button><button class="text-action danger-text" (click)="changeQuote(row,'Rechazada')">Rechazar</button>}
        @if(canMutate() && entity()?.key==='proyecto' && row['estado']!=='Cancelado' && row['estado']!=='Facturada'){<button class="text-action" [disabled]="assigningProjectId()!==null" (click)="assignTech(row)">Asignar técnico</button>@if(row['estado']==='Aprobada'){<button class="text-action" (click)="changeProjectState(row,'En campo')">Iniciar campo</button>}@if(row['estado']==='En campo'){<button class="text-action" (click)="changeProjectState(row,'Informe entregado')">Entregar informe</button>}@if(row['estado']==='Informe entregado'){<button class="text-action" (click)="changeProjectState(row,'Facturada')">Facturar</button>}}
        @if(canMutate() && entity()?.key==='pago' && row['estado']!=='Anulado'){<button class="text-action danger-text" (click)="remove(row)">Anular</button>}
        @if(canDeleteRow(row) && entity()?.key!=='pago'){<button class="text-action danger-text" [attr.aria-label]="deleteLabel()" (click)="remove(row)">{{deleteLabel()}}</button>}
      </div></td></tr>}
      @if(!rows().length && !loading()){<tr><td [attr.colspan]="columns().length+1"><div class="empty-state">No se encontraron registros.</div></td></tr>}
    </tbody></table></div>
    <footer class="pagination"><span>{{total()}} registros · mostrando {{rows().length}} desde {{offset()+1}}</span><div><button class="button button-outline" (click)="previous()" [disabled]="offset()===0 || loading()">← Anterior</button><button class="button button-outline" (click)="next()" [disabled]="offset()+limit()>=total() || loading()">Siguiente →</button></div></footer>
    @if(loading()){<div class="loading-line">Cargando datos…</div>}</article>
    @if(editorOpen()){<div class="modal-backdrop" (click)="closeEditor()"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="editor-title" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (click)="$event.stopPropagation()"><div class="panel-heading"><div><p class="eyebrow">{{editing()?'ACTUALIZAR':'NUEVO REGISTRO'}}</p><h2 id="editor-title">{{editing()?'Editar':'Crear'}} {{entity()?.singular}}</h2></div><div class="modal-heading-actions">@if(entity()?.key==='cotizacion'){<button class="button button-outline" type="button" (click)="refreshRelationOptions()" [disabled]="relationOptionsLoading()">↻ Actualizar opciones</button>}<button class="icon-button" (click)="closeEditor()" aria-label="Cerrar">×</button></div></div>
      <form id="editorForm" class="form-grid" [formRoot]="editorForm">@for(field of editorFields();track field.key){@if(!editing() || field.key!=='password'){<label [class.span-two]="field.type==='textarea'">{{field.label}}@if(field.type==='textarea'){<textarea [formField]="stringField(field.key)" rows="3"></textarea>}@else if(field.optionSource){<select [formField]="stringField(field.key)" (change)="relationChanged(field, $event)"><option value="">{{relationPlaceholder(field)}}</option>@for(option of optionsFor(field);track option.value){<option [value]="option.value" [disabled]="option.disabled || false">{{option.label}}</option>}</select>}@else if(field.type==='select'){<select [formField]="stringField(field.key)"><option value="">Seleccione…</option>@for(opt of field.options || [];track opt.value){<option [value]="opt.value">{{opt.label}}</option>}</select>}@else if(field.type==='checkbox'){<input class="checkbox-input" type="checkbox" [formField]="booleanField(field.key)"/>}@else{<input [type]="field.type || 'text'" [formField]="editorForm[field.key]" [step]="field.key==='monto' ? '0.01' : 'any'" [placeholder]="field.placeholder || ''"/>}@if(editorForm[field.key]().touched() && editorForm[field.key]().invalid()){<small class="field-error">{{editorForm[field.key]().errors()[0]?.message}}</small>}</label>}}</form>
      <div class="modal-actions"><button class="button button-outline" type="button" (click)="closeEditor()">Cancelar</button><button class="button button-primary" form="editorForm" type="submit" [disabled]="saving() || editorForm().invalid() || relationOptionsLoading()">{{saving()?'Guardando…':relationOptionsLoading()?'Cargando opciones…':'Guardar'}}</button></div>
    </section></div>}
    @if(detail()){<div class="modal-backdrop" (click)="detail.set(null)"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="detail-title" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (click)="$event.stopPropagation()"><div class="panel-heading"><h2 id="detail-title">Detalle</h2><button class="icon-button" aria-label="Cerrar detalle" (click)="detail.set(null)">×</button></div><dl class="detail-grid">@for(item of detailEntries();track item[0]){<div><dt>{{labelFor(item[0])}}</dt><dd>{{formatCell(item[1])}}</dd></div>}</dl></section></div>}
  </section>
` })
export class ResourcePageComponent {
  private readonly route = inject(ActivatedRoute); private readonly router = inject(Router); private readonly api = inject(ApiService); private readonly auth = inject(AuthService); private readonly feedback = inject(FeedbackService);
  entity = signal<EntityDefinition | null>(null); rows = signal<any[]>([]); total = signal(0); offset = signal(0); limit = signal(20); loading = signal(false); saving = signal(false); relationOptionsLoading = signal(false); requestRecords = signal<any[]>([]); relationOptions = signal<Record<string, { label: string; value: number; disabled?: boolean }[]>>({});
  readonly assigningProjectId = signal<number | null>(null);
  readonly searchModel = signal({query: ''}); readonly searchForm = form(this.searchModel);
  readonly editorModel = signal<Record<string, string | number | boolean | null>>({});
  editorOpen = signal(false); editing = signal<any | null>(null); detail = signal<any | null>(null);
  readonly editorForm = form(this.editorModel, schema => applyEach(schema, field => {
    required(field, { when: ({key}) => this.fieldRequired(key()), message: 'Este campo es obligatorio.' });
    validate(field, ({key, value}) => {
      const definition = this.editorFields().find(item => item.key === key());
      const current = value();
      if (current === '' || current === null || current === undefined) return null;
      if (definition?.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(current))) return { kind: 'email', message: 'Ingrese un correo válido.' };
      if (definition?.type === 'number') {
        const number = Number(current);
        if (!Number.isFinite(number)) return {kind: 'number', message: 'Ingrese un número válido.'};
        if (['latitud','longitud'].includes(key())) { const bound = key() === 'latitud' ? 90 : 180; if (Math.abs(number) > bound) return {kind: 'coordinate', message: 'Coordenada fuera de rango.'}; }
        else if (number <= 0) return {kind: 'min', message: 'Ingrese un número positivo.'};
      }
      if (key() === 'motivo' && String(current).trim().length > 500) return {kind: 'length', message: 'El motivo admite hasta 500 caracteres.'};
      return null;
    });
  }), { submission: { action: async () => { await this.save(); } } });
  @HostListener('document:keydown.escape') onEscape() { if (this.feedback.active()) return; if (this.detail()) this.detail.set(null); else if (!this.saving()) this.closeEditor(); }
  stringField(key: string) { return this.editorForm[key] as FieldTree<string>; }
  booleanField(key: string) { return this.editorForm[key] as FieldTree<boolean>; }
  isClient() { return this.auth.hasRole([3]); }
  canManageResource() { return this.canMutate() || (this.entity()?.key === 'solicitud' && this.isClient()) || (this.entity()?.key === 'visita' && this.auth.hasRole([2])); }
  editorFields() { return (this.entity()?.fields || []).filter(field => !(this.editing() ? field.createOnly || field.key === 'password' : field.editOnly)); }
  fieldRequired(key: string) { return !!this.editorFields().find(field => field.key === key)?.required && !(this.entity()?.key === 'solicitud' && ['nombre_completo','email'].includes(key) && !!this.editorModel()['cliente_id']); }
  canEditRow(row: any) {
    if (!this.canEdit()) return false;
    switch (this.entity()?.key) {
      case 'cotizacion': return row.estado === 'Cotizacion';
      case 'pago': return row.estado === 'Pendiente';
      case 'solicitud': return row.estado === 'Recibida';
      case 'proyecto': return !['Cancelado','Facturada'].includes(row.estado);
      case 'visita': return !row.anulada && row.estado_proyecto === 'En campo' && (this.canMutate() || String(row.tecnico_id) === String(this.auth.user()?.id));
      default: return true;
    }
  }
  canDeleteRow(row: any) {
    if (!this.canDelete()) return false;
    if (this.entity()?.key === 'proyecto') return ['Aprobada','En campo'].includes(row.estado);
    return ['solicitud','visita','cotizacion'].includes(this.entity()?.key || '') ? this.canEditRow(row) : true;
  }
  deleteLabel() { return ['solicitud','proyecto'].includes(this.entity()?.key || '') ? 'Cancelar' : this.entity()?.key === 'visita' ? 'Anular' : 'Eliminar'; }
  filter() { this.offset.set(0); this.load(); }
  clearSearch() { this.searchForm().reset({query: ''}); this.filter(); }
  constructor() { this.route.data.subscribe(data => { const definition = ENTITIES[data['entity'] as string]; this.entity.set(definition && definition.key === 'solicitud' && this.isClient() ? {...definition, title: 'Mis solicitudes', fields: definition.fields.filter(field => ['servicio_id','descripcion'].includes(field.key))} : definition || null); this.offset.set(0); this.searchForm().reset({query: ''}); this.closeEditor(); this.detail.set(null); this.load(); if (this.entity()?.key === 'cotizacion' && this.canMutate()) { const id = this.route.snapshot.queryParamMap.get('solicitud'); if (id) this.prefillRequest(id); } }); }
  columns() { const key = this.entity()?.key; const map: Record<string, string[]> = { usuario: ['id', 'username', 'nombre_completo', 'email', 'rol_id', 'activo'], cliente: ['id', 'cedula', 'nombre_completo', 'email', 'telefono', 'activo'], servicio: ['id', 'nombre', 'descripcion', 'activo'], solicitud: ['id', 'nombre_completo', 'email', 'servicio_id', 'descripcion', 'estado', 'fecha_registro'], cotizacion: ['id', 'cliente_id', 'servicio_id', 'monto', 'moneda', 'estado'], proyecto: ['id', 'nombre', 'cliente_id', 'estado'], pago: ['id', 'proyecto_id', 'tipo', 'monto', 'estado', 'fecha_pago'], visita: ['id', 'proyecto_id', 'fecha_captura', 'observaciones', 'latitud', 'longitud', 'anulada', 'revision'] }; return map[key || ''] || ['id']; }
  labelFor(key: string) { const labels: Record<string, string> = { id: 'ID', username: 'Usuario', nombre_completo: 'Nombre', nombre: 'Nombre', email: 'Correo', rol_id: 'Rol', activo: 'Activo', cedula: 'Cédula', telefono: 'Teléfono', servicio_id: 'Servicio', proyecto_id: 'Proyecto', cliente_id: 'Cliente', monto: 'Monto', moneda: 'Moneda', estado: 'Estado', tipo: 'Hito', fecha_pago: 'Fecha de pago', fecha_captura: 'Fecha de visita', descripcion: 'Descripción', observaciones: 'Observaciones', latitud: 'Latitud', longitud: 'Longitud', created_at: 'Fecha de solicitud', fecha_registro: 'Fecha de solicitud', anulada: 'Vigencia', revision: 'Revisión', estado_proyecto: 'Estado del proyecto' }; return labels[key] || key.replaceAll('_', ' '); }
  canMutate() { return this.auth.hasRole([1]); }
  canCreate() { return (this.canManageResource() || (this.entity()?.key === 'proyecto' && this.isClient())) && !!this.entity()?.canCreate && (this.entity()?.key !== 'visita' || this.auth.hasRole([2])); }
  canEdit() { return this.canManageResource() && !!this.entity()?.canEdit; }
  canDelete() { return this.canManageResource() && !!this.entity()?.canDelete; }
  searchHint() { const key = this.entity()?.key; return key === 'usuario' ? 'Nombre de usuario' : key === 'cliente' ? 'Nombre o cédula' : key === 'servicio' ? 'Nombre de servicio' : key === 'proyecto' ? 'Nombre del proyecto' : key === 'visita' ? 'ID del proyecto' : key === 'pago' ? 'Tipo (Anticipo/Final) o estado' : key === 'cotizacion' || key === 'solicitud' ? 'Estado del registro' : 'Filtrar'; }
  filterParams(): Record<string, string | number | null> { const key = this.entity()?.key; const value = this.searchModel().query.trim(); if (key === 'visita') return /^\d+$/.test(value) ? {proyecto_id: Number(value), incluir_anuladas: '1'} : {incluir_anuladas: '1'}; if (!value) return {}; if (key === 'cliente') return /^\d+$/.test(value) ? { cedula: value } : { nombre: value }; if (['usuario', 'servicio', 'proyecto'].includes(key || '')) return { nombre: value }; if (key === 'pago') return ['Anticipo', 'Final'].includes(value) ? { tipo: value } : ['Pendiente', 'Recibido'].includes(value) ? { estado: value } : {}; if (key === 'cotizacion' || key === 'solicitud') return { estado: value }; return {}; }
  load() { const e = this.entity(); if (!e) return; this.loading.set(true); this.api.page<any>(e.key, this.offset(), this.limit(), this.filterParams()).subscribe({ next: result => { this.rows.set(result.data || []); this.total.set(result.pagination?.total ?? result.data?.length ?? 0); this.loading.set(false); }, error: err => { this.loading.set(false); this.feedback.error(apiError(err), `No se pudieron cargar ${e.title.toLowerCase()}`); } }); }
  previous() { this.offset.set(Math.max(0, this.offset() - this.limit())); this.load(); }
  next() { this.offset.set(this.offset() + this.limit()); this.load(); }
  formatCell(value: any, key?: string) { if (value === null || value === undefined || value === '') return '—'; if (key === 'anulada') return value ? 'Anulada' : 'Vigente'; if (typeof value === 'boolean') return value ? 'Sí' : 'No'; if (key === 'rol_id') return Number(value) === 1 ? 'Administrador' : Number(value) === 2 ? 'Técnico' : 'Cliente'; if (typeof value === 'object') return JSON.stringify(value); return String(value); }
  startCreate() {
    if (this.entity()?.key === 'solicitud' && this.isClient()) { void this.router.navigateByUrl('/solicitar'); return; }
    if (this.entity()?.key === 'visita') { void this.router.navigateByUrl('/tecnico/visitas'); return; }
    this.editing.set(null);
    const values: Record<string, any> = {};
    for (const field of this.editorFields()) values[field.key] = field.type === 'checkbox' ? true : field.type === 'number' ? null : field.key === 'moneda' ? 'CRC' : field.key === 'estado' ? 'Pendiente' : field.key === 'fecha_pago' ? toLocalDateTime() : '';
    this.editorForm().reset(values); this.editorOpen.set(true); this.loadRelationOptions();
  }
  startEdit(row: any) {
    this.editing.set(row);
    const values: Record<string, any> = {};
    for (const field of this.editorFields()) {
      if (field.key === 'password') continue;
      const value = row[field.key];
      values[field.key] = field.type === 'checkbox' ? !!value : field.type === 'number' ? (value === null || value === '' || value === undefined ? null : Number(value)) : ['fecha_pago','fecha_captura'].includes(field.key) && value ? toLocalDateTime(new Date(value)) : field.type === 'select' ? String(value ?? '') : value ?? '';
    }
    this.editorForm().reset(values); this.editorOpen.set(true); this.loadRelationOptions();
  }
  quoteRequest(row: any) { void this.router.navigate(['/admin/cotizaciones'], {queryParams: {solicitud: row.id}}); }
  private prefillRequest(id: string) {
    this.api.one<any>('solicitud', id).subscribe({next: result => {
      this.startCreate();
      const request = result.data;
      this.editorModel.update(value => ({...value, solicitud_id: String(request.id), cliente_id: request.cliente_id ? String(request.cliente_id) : '', servicio_id: String(request.servicio_id), descripcion: request.descripcion}));
    }, error: error => this.feedback.error(apiError(error), 'No se pudo cargar la solicitud')});
  }
  closeEditor() { this.editorOpen.set(false); this.editing.set(null); }
  refreshRelationOptions() { this.loadRelationOptions(); }
  optionsFor(field: FieldDefinition) { return field.optionSource ? this.relationOptions()[field.optionSource] || [] : []; }
  relationPlaceholder(field: FieldDefinition) {
    if (this.relationOptionsLoading()) return 'Cargando opciones…';
    const options = this.optionsFor(field);
    if (field.key === 'solicitud_id') return options.length ? 'Sin vincular solicitud' : 'Sin solicitudes disponibles';
    if (field.optionSource === 'proyecto') return options.length ? 'Seleccione un proyecto...' : 'No hay proyectos disponibles';
    if (field.optionSource === 'cotizacion') return options.length ? (this.isClient() ? 'Seleccione una propuesta enviada o aceptada…' : 'Seleccione una cotización aceptada…') : 'No hay cotizaciones disponibles';
    return options.some(option => !option.disabled) ? 'Seleccione…' : `No hay ${field.optionSource === 'cliente' ? 'clientes' : 'servicios'} activos`;
  }
  relationChanged(field: FieldDefinition, event: Event) {
    if (field.key !== 'solicitud_id') return;
    const request = this.requestRecords().find(item => String(item.id) === String((event.target as HTMLSelectElement).value));
    if (request) this.editorModel.update(value => ({...value, servicio_id: String(request.servicio_id), ...(request.cliente_id ? {cliente_id: String(request.cliente_id)} : {})}));
  }
  private loadRelationOptions() {
    const sources = [...new Set(this.editorFields().flatMap(field => field.optionSource ? [field.optionSource] : []))];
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
            ? records[index].filter(record => record['estado'] !== 'Cancelada' && serviceNames.has(Number(record['servicio_id'])))
            : source === 'proyecto' ? records[index].filter(record => record['estado'] !== 'Cancelado') : source === 'cotizacion' ? records[index].filter(record => record['estado'] === 'Aprobada' || (this.isClient() && record['estado'] === 'Enviada')) : records[index];
          options[source] = availableRecords.map(record => ({
            value: Number(record['id']),
            disabled: ['cliente','servicio'].includes(source) && record['activo'] !== true,
            label: source === 'proyecto' ? `${record['nombre'] || 'Proyecto sin nombre'} · ${record['cliente']} · ${record['estado']}` : source === 'cliente'
              ? `${record['nombre_completo'] || `Cliente #${record['id']}`} · ID ${record['id']}${record['activo'] === true ? '' : ' · INACTIVO'}`
              : source === 'servicio'
                ? `${record['nombre'] || `Servicio #${record['id']}`} · ID ${record['id']}${record['activo'] === true ? '' : ' · INACTIVO'}`
                : source === 'cotizacion' ? `Cotización #${record['id']} · Cliente #${record['cliente_id']} · CRC ${record['monto']}` : `Solicitud #${record['id']} · ${record['nombre_completo'] || record['email'] || 'Sin nombre'} · ${serviceNames.get(Number(record['servicio_id'])) || `Servicio #${record['servicio_id']}`}`
          }));
        });
        const requestIndex = sources.indexOf('solicitud');
        this.requestRecords.set(requestIndex < 0 ? [] : records[requestIndex]);
        this.relationOptions.set(options);
        this.relationOptionsLoading.set(false);
      },
      error: err => {
        this.relationOptionsLoading.set(false);
        this.feedback.error(apiError(err), 'No se pudieron cargar las opciones');
      }
    });
  }
  private loadAll(source: RelationSource) {
    const pageAt = (offset: number) => source === 'servicio' && this.isClient()
      ? this.api.get<PageResult<any>>('/public/servicio', {offset, limit: 100})
      : this.api.page<any>(source, offset, 100);
    return pageAt(0).pipe(
      expand(page => page.pagination.offset + page.pagination.limit < page.pagination.total
        ? pageAt(page.pagination.offset + page.pagination.limit) : EMPTY),
      reduce((records, page) => records.concat(page.data || []), [] as any[])
    );
  }
  async save() {
    const entity = this.entity(); if (!entity || !(this.canManageResource() || (entity.key === 'proyecto' && this.isClient() && !this.editing())) || this.saving()) return;
    if (entity.key === 'proyecto' && this.isClient() && !this.editing() && !await this.feedback.confirm('Aceptar cotización', 'Al continuar aceptas el monto y la descripción de la cotización seleccionada y se creará tu proyecto. ¿Deseas continuar?')) return;
    this.saving.set(true);
    const body: Record<string, any> = {...this.editorModel()};
    for (const key of ['fecha_pago','fecha_captura']) if (body[key]) body[key] = new Date(body[key]).toISOString();
    if (body['monto'] !== undefined) body['monto'] = String(body['monto']);
    for (const field of this.editorFields()) {
      if (field.key.endsWith('_id')) body[field.key] = body[field.key] === '' || body[field.key] == null ? null : Number(body[field.key]);
    }
    const current = this.editing();
    if (entity.key === 'proyecto' && this.isClient() && !current) body['aceptar_cotizacion'] = true;
    if (entity.key === 'visita' && current) body['revision'] = current.revision;
    try {
      const result: any = await firstValueFrom(current ? this.api.put('/' + entity.key + '/' + current.id, body) : this.api.post('/' + entity.key, body));
      this.closeEditor(); if (result.repetido && entity.key === 'proyecto') { this.detail.set(result.data); this.feedback.info('Proyecto existente', 'La cotización ya tenía proyecto. Se abrió su detalle sin crear otro.'); } else this.feedback.success('Cambios guardados', entity.singular + ' guardado correctamente.'); this.load();
    } catch (error) { this.feedback.error(apiError(error), 'No se pudo guardar ' + entity.singular); }
    finally { this.saving.set(false); }
  }
  async remove(row: any) {
    const entity = this.entity(); if (!entity || !this.canDeleteRow(row)) return;
    let body: Record<string, unknown> | undefined;
    if (['solicitud','proyecto','visita'].includes(entity.key)) {
      const motivo = await this.feedback.prompt('Motivo de la operación', 'Indique por qué desea cancelar o anular el registro. El motivo se conservará en el historial.', {placeholder: 'Motivo (hasta 500 caracteres)'});
      if (!motivo) return;
      if (motivo.length > 500) { this.feedback.error('El motivo admite hasta 500 caracteres.'); return; }
      body = {motivo, ...(entity.key === 'visita' ? {revision: row.revision} : {})};
    }
    if (!await this.feedback.confirm('Confirmar operación', ['solicitud','proyecto','visita'].includes(entity.key) ? 'Se conservarán el registro y su historial. ¿Desea continuar?' : '¿Desea anular o eliminar este registro?')) return;
    this.api.delete('/' + entity.key + '/' + row.id, body).subscribe({next: () => {this.feedback.success('Operación completada', 'Registro actualizado correctamente.'); this.load();}, error: error => this.feedback.error(apiError(error), 'No se pudo completar la operación')});
  }
  inspect(row: any) { const entity = this.entity(); if (!entity) return; this.api.one<any>(entity.key, row.id).subscribe({next: result => this.detail.set(result.data), error: error => this.feedback.error(apiError(error), 'No se pudo cargar el detalle')}); }
  detailEntries() { return Object.entries(this.detail() || {}); }
  async changeQuote(row: any, estado: string) { if (!await this.feedback.confirm('Confirmar cambio', estado === 'Aprobada' ? '¿Aceptar esta cotización y crear el proyecto con el monto indicado?' : `¿Cambiar la cotización a «${estado}»?`)) return; this.api.post(`/cotizacion/${row.id}/estado`, { estado }).subscribe({ next: () => { this.feedback.success('Cotización actualizada', `Cotización ${estado.toLowerCase()}.`); this.load(); }, error: err => this.feedback.error(apiError(err), 'No se pudo actualizar la cotización') }); }
  async changeProjectState(row: any, estado: string) { const body: Record<string, string> = { estado }; if (estado === 'Informe entregado') { const ref = await this.feedback.prompt('Referencia del informe', 'Ingresa la referencia del informe.', { placeholder: 'Referencia' }); if (!ref) return; body['informe_referencia'] = ref; } if (estado === 'Facturada') { const ref = await this.feedback.prompt('Referencia de la factura', 'Ingresa la referencia de la factura.', { placeholder: 'Referencia' }); if (!ref) return; body['factura_referencia'] = ref; } if (!await this.feedback.confirm('Avanzar proyecto', `¿Avanzar el proyecto a «${estado}»?`)) return; this.api.post(`/proyecto/${row.id}/estado`, body).subscribe({ next: () => { this.feedback.success('Proyecto actualizado', `Proyecto actualizado a «${estado}».`); this.load(); }, error: err => this.feedback.error(apiError(err), 'No se pudo actualizar el proyecto') }); }
  async assignTech(row: any) {
    if (this.assigningProjectId() !== null) return;
    this.assigningProjectId.set(Number(row.id));
    try {
      const [users, project] = await Promise.all([
        firstValueFrom(this.loadAll('usuario')),
        firstValueFrom(this.api.one<any>('proyecto', row.id))
      ]);
      const assigned = new Set((project.data.tecnicos || []).map((user: any) => Number(user.id)));
      const options = users.filter(user => Number(user.rol_id) === 2 && user.activo === true && !assigned.has(Number(user.id)))
        .sort((a, b) => String(a.nombre_completo).localeCompare(String(b.nombre_completo), 'es'))
        .map(user => ({value: String(user.id), label: `${user.nombre_completo} (${user.username})`}));
      if (!options.length) { this.feedback.info('Asignar técnico', 'No hay técnicos activos pendientes de asignar a este proyecto.'); return; }
      const technicianId = await this.feedback.select('Asignar técnico', `Selecciona quién trabajará en ${row.nombre}.`, options);
      if (technicianId === null) return;
      await firstValueFrom(this.api.post(`/proyecto/${row.id}/tecnico`, {tecnico_id: Number(technicianId)}));
      this.feedback.success('Técnico asignado', 'El proyecto se actualizó correctamente.'); this.load();
    } catch (error) { this.feedback.error(apiError(error), 'No se pudo asignar el técnico'); }
    finally { this.assigningProjectId.set(null); }
  }
}
