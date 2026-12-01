import { describe, expect, it } from 'vitest';
import { FeedbackService } from './feedback.service';

describe('FeedbackService', () => {
  it('resolves confirm and prompt requests with the accepted values', async () => {
    const feedback = new FeedbackService();
    const confirmation = feedback.confirm('Confirmar', '¿Continuar?');

    const prompt = feedback.prompt('Referencia', 'Ingresa una referencia.');
    feedback.accept();
    await expect(confirmation).resolves.toBe(true);
    expect(feedback.active()?.kind).toBe('prompt');

    feedback.accept('REF-123');
    await expect(prompt).resolves.toBe('REF-123');
    expect(feedback.active()).toBeNull();
  });

  it('resolves canceled confirm and prompt requests without continuing', async () => {
    const feedback = new FeedbackService();
    const confirmation = feedback.confirm('Confirmar', '¿Continuar?');
    feedback.dismiss();
    await expect(confirmation).resolves.toBe(false);

    const prompt = feedback.prompt('Referencia', 'Ingresa una referencia.');
    feedback.dismiss();
    await expect(prompt).resolves.toBeNull();
  });

  it('does not enqueue duplicate notices', () => {
    const feedback = new FeedbackService();
    feedback.error('Falló la carga.', 'Error');
    feedback.error('Falló la carga.', 'Error');

    expect(feedback.active()).toEqual({
      kind: 'error',
      title: 'Error',
      message: 'Falló la carga.'
    });

    feedback.dismiss();
    expect(feedback.active()).toBeNull();
  });
});
