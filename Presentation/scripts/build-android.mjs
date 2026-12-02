import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const apiFlag = process.argv.indexOf('--api');
const address = apiFlag >= 0 ? process.argv[apiFlag + 1] : process.env.ANDROID_API_URL || 'http://10.0.2.2:9091/api';
let api;
try {
  api = new URL(address);
  if (!['http:', 'https:'].includes(api.protocol) || api.username || api.password || api.search || api.hash) throw new Error();
} catch {
  console.error('Indica una URL HTTP o HTTPS válida para la API con --api o ANDROID_API_URL.');
  process.exit(1);
}
const apiUrl = api.href.replace(/\/$/, '');
console.log(`API de Android: ${apiUrl}`);
for (const [entry, args] of [
  ['@angular/cli/bin/ng.js', ['build', '--configuration', 'android', '--define', `ANDROID_API_URL=${JSON.stringify(apiUrl)}`]],
  ['@capacitor/cli/bin/capacitor', ['sync', 'android']]
]) {
  const result = spawnSync(process.execPath, [resolve(root, 'node_modules', entry), ...args], {cwd: root, stdio: 'inherit'});
  if (result.error) { console.error(result.error.message); process.exit(1); }
  if (result.status !== 0) process.exit(result.status || 1);
}
