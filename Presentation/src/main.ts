import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig).catch(error => {
  console.error(error);
  const root = document.querySelector('app-root');
  if (!root) return;
  const panel = document.createElement('section');
  panel.style.cssText = 'padding:2rem;font-family:Arial,sans-serif;background:#f5f8f5;color:#17211d;min-height:100vh';
  panel.setAttribute('role', 'alert');
  const title = document.createElement('h1'); title.textContent = 'No se pudo iniciar la aplicacion';
  const message = document.createElement('p'); message.textContent = 'Vuelve a abrir la pantalla. Tus visitas pendientes no se borraran.';
  const retry = document.createElement('button'); retry.textContent = 'Volver a intentar'; retry.onclick = () => location.assign('/');
  panel.append(title, message, retry); root.replaceChildren(panel);
});
