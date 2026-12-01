/** Valor de datetime-local en la zona del dispositivo; la conversión a UTC se hace al enviar. */
export function toLocalDateTime(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
