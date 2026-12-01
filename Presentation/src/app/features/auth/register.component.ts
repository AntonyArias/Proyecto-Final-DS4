import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, email, form, maxLength, minLength, pattern, required, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { FeedbackService } from '../../shared/feedback.service';
import { apiError } from '../../shared/errors';

@Component({
  standalone: true,
  imports: [RouterLink, FormField, FormRoot],
  templateUrl: './register.component.html',
  styleUrls: ['./login.component.css', './register.component.css']
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly feedback = inject(FeedbackService);
  readonly model = signal({ username: '', password: '', confirmacion: '', nombre_completo: '', email: '', cedula: '', telefono: '', direccion: '' });
  readonly registrationForm = form(this.model, schema => {
    required(schema.username); pattern(schema.username, /^[a-z0-9]{8,16}$/, { message: 'Use entre 8 y 16 letras minúsculas o números.' });
    required(schema.password); minLength(schema.password, 8); maxLength(schema.password, 64);
    pattern(schema.password, /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[@$!%*?&])[\s\S]{8,64}$/, { message: 'Incluya mayúscula, minúscula, número y un símbolo @$!%*?&.' });
    required(schema.confirmacion);
    validate(schema.confirmacion, ({ value, valueOf }) => value() === valueOf(schema.password) ? null : { kind: 'confirmation', message: 'Las contraseñas no coinciden.' });
    required(schema.nombre_completo); maxLength(schema.nombre_completo, 150);
    required(schema.email); email(schema.email, { message: 'Ingrese un correo válido.' }); maxLength(schema.email, 150);
    required(schema.cedula); maxLength(schema.cedula, 30);
    maxLength(schema.telefono, 30); maxLength(schema.direccion, 500);
  }, { submission: { action: async () => {
    const { confirmacion, ...data } = this.model();
    try { await firstValueFrom(this.auth.register(data)); }
    catch (error) { this.feedback.error(apiError(error), 'No se pudo crear la cuenta'); return; }
    // Una falla de conexión al iniciar sesión no debe repetir un registro que ya se completó.
    try {
      await firstValueFrom(this.auth.login(data.username.trim(), data.password));
      await this.router.navigateByUrl('/solicitar');
      this.feedback.success('Cuenta creada', 'Ya puedes solicitar cotizaciones y responder las ofertas desde tu cuenta.');
    } catch {
      await this.router.navigateByUrl('/login');
      this.feedback.info('Cuenta creada', 'Tu cuenta ya existe. Inicia sesión con el usuario y contraseña que acabas de registrar.');
    }
  } } });
}
