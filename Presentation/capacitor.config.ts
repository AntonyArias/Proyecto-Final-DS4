import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'cr.ucr.gestionforestal',
  appName: 'Gestión Forestal',
  webDir: 'dist/gestion_ambiental/browser',
  // Solo desarrollo local (API HTTP en 10.0.2.2); producción debe usar HTTPS y desactivarlo.
  android: { backgroundColor: '#f5f8f5', allowMixedContent: true },
  server: { androidScheme: 'https', cleartext: true }
};
export default config;
