import { EntityDefinition } from './models';

export const ENTITIES: Record<string, EntityDefinition> = {
  usuario: { key: 'usuario', title: 'Usuarios', singular: 'usuario', icon: '♙', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'username', label: 'Usuario', required: true }, { key: 'password', label: 'Contraseña', type: 'password', required: true }, { key: 'nombre_completo', label: 'Nombre completo', required: true }, { key: 'email', label: 'Correo electrónico', type: 'email', required: true }, { key: 'rol_id', label: 'Rol', type: 'select', required: true, options: [{ label: 'Administrador', value: 1 }, { label: 'Técnico', value: 2 }, { label: 'Cliente', value: 3 }] }, { key: 'activo', label: 'Activo', type: 'checkbox' }
  ] },
  cliente: { key: 'cliente', title: 'Clientes', singular: 'cliente', icon: '♧', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'cedula', label: 'Cédula', required: true }, { key: 'nombre_completo', label: 'Nombre completo', required: true }, { key: 'email', label: 'Correo electrónico', type: 'email', required: true }, { key: 'telefono', label: 'Teléfono' }, { key: 'direccion', label: 'Dirección', type: 'textarea' }, { key: 'usuario_id', label: 'ID de usuario vinculado', type: 'number' }, { key: 'activo', label: 'Activo', type: 'checkbox' }
  ] },
  servicio: { key: 'servicio', title: 'Servicios', singular: 'servicio', icon: '▤', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'nombre', label: 'Nombre', required: true }, { key: 'descripcion', label: 'Descripción', type: 'textarea', required: true }, { key: 'activo', label: 'Activo', type: 'checkbox' }
  ] },
  solicitud: { key: 'solicitud', title: 'Solicitudes recibidas', singular: 'solicitud', icon: '▧', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'cliente_id', label: 'Cliente vinculado (opcional)', type: 'select', optionSource: 'cliente' },
    { key: 'servicio_id', label: 'Servicio', type: 'select', optionSource: 'servicio', required: true },
    { key: 'nombre_completo', label: 'Nombre del solicitante', required: true },
    { key: 'email', label: 'Correo del solicitante', type: 'email', required: true },
    { key: 'telefono', label: 'Teléfono' }, { key: 'descripcion', label: 'Descripción del proyecto', type: 'textarea', required: true }
  ] },
  cotizacion: { key: 'cotizacion', title: 'Cotizaciones', singular: 'cotización', icon: '▤', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'solicitud_id', label: 'Solicitud vinculada (opcional)', type: 'select', optionSource: 'solicitud' }, { key: 'cliente_id', label: 'Cliente', type: 'select', optionSource: 'cliente', required: true }, { key: 'servicio_id', label: 'Servicio', type: 'select', optionSource: 'servicio', required: true }, { key: 'descripcion', label: 'Descripción', type: 'textarea', required: true }, { key: 'monto', label: 'Monto en CRC', type: 'number', required: true, placeholder: '150000.00' }, { key: 'moneda', label: 'Moneda', type: 'select', required: true, options: [{ label: 'CRC', value: 'CRC' }] }
  ] },
  proyecto: { key: 'proyecto', title: 'Proyectos', singular: 'proyecto', icon: '▱', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'cotizacion_id', label: 'Cotización aceptada por el cliente', type: 'select', optionSource: 'cotizacion', required: true, createOnly: true },
    { key: 'nombre', label: 'Nombre del proyecto', required: true }
  ] },
  pago: { key: 'pago', title: 'Pagos', singular: 'pago', icon: '▣', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'proyecto_id', label: 'Proyecto', type: 'select', optionSource: 'proyecto', required: true }, { key: 'tipo', label: 'Hito', type: 'select', required: true, options: [{ label: 'Anticipo', value: 'Anticipo' }, { label: 'Final', value: 'Final' }] }, { key: 'monto', label: 'Monto en CRC', type: 'number', required: true }, { key: 'estado', label: 'Estado', type: 'select', required: true, options: [{ label: 'Pendiente', value: 'Pendiente' }, { label: 'Recibido', value: 'Recibido' }] }, { key: 'fecha_pago', label: 'Fecha y hora', type: 'datetime-local', required: true }, { key: 'referencia', label: 'Referencia', required: true }, { key: 'moneda', label: 'Moneda', type: 'select', options: [{ label: 'CRC', value: 'CRC' }] }
  ] },
  visita: { key: 'visita', title: 'Bitácoras de campo', singular: 'visita', icon: '⌖', canCreate: true, canEdit: true, canDelete: true, fields: [
    { key: 'fecha_captura', label: 'Fecha y hora de captura', type: 'datetime-local', required: true },
    { key: 'observaciones', label: 'Observaciones', type: 'textarea', required: true },
    { key: 'latitud', label: 'Latitud', type: 'number', required: true },
    { key: 'longitud', label: 'Longitud', type: 'number', required: true },
    { key: 'motivo', label: 'Motivo de la corrección', type: 'textarea', required: true, editOnly: true }
  ] }
};
