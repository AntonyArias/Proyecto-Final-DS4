export function apiError(error: any): string {
  if (error instanceof Error && error.message) return error.message;
  const body = error?.error;
  if (typeof body?.error === 'string') return body.error;
  if (body?.errors && typeof body.errors === 'object') return Object.values(body.errors).join(' ');
  if (error?.status === 0) return 'No fue posible conectar con el servidor. Comprueba que la API esté disponible.';
  if (error?.status === 401) return 'Tu sesión venció. Inicia sesión nuevamente.';
  if (error?.status === 403) return 'Tu perfil no tiene permiso para esta operación.';
  return 'Ocurrió un error al procesar la solicitud.';
}
