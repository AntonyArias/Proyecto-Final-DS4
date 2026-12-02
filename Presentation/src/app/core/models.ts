export type RoleId = 1 | 2 | 3;
export interface SessionUser { id: string; username: string; rol_id: RoleId; nombre_completo?: string; }
export interface SessionTokens { token: string; tkRef: string; expires_in: number; user: SessionUser; }
export interface ClientRegistration { username: string; password: string; nombre_completo: string; email: string; cedula: string; telefono: string; direccion: string; }
export interface PageResult<T> { data: T[]; pagination: { offset: number; limit: number; total: number }; }
export type EntityKey = 'usuario' | 'cliente' | 'servicio' | 'solicitud' | 'cotizacion' | 'proyecto' | 'pago' | 'visita';
export type RelationSource = Extract<EntityKey, 'cliente' | 'servicio' | 'solicitud' | 'cotizacion' | 'proyecto' | 'usuario'>;
export interface FieldDefinition { key: string; label: string; type?: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'select' | 'date' | 'datetime-local' | 'checkbox'; required?: boolean; options?: { label: string; value: string | number }[]; optionSource?: RelationSource; placeholder?: string; createOnly?: boolean; editOnly?: boolean; }
export interface EntityDefinition { key: EntityKey; title: string; singular: string; icon: string; fields: FieldDefinition[]; canCreate: boolean; canEdit: boolean; canDelete: boolean; }
