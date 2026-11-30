import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'cr.ucr.gestionforestal',
  appName: 'Gestión Forestal',
  webDir: 'dist/gestion_ambiental/browser',
  android: { backgroundColor: '#f5f8f5' },
  server: { androidScheme: 'https', cleartext: true }
};
export default config;
