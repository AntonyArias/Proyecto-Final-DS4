import { Component, HostListener, effect, inject, signal, untracked } from '@angular/core';
import { FormField, FormRoot, form, required, validate } from '@angular/forms/signals';
import { A11yModule } from '@angular/cdk/a11y';
import { AppIconComponent, AppIconName } from './icon.component';
import { FeedbackDialog, FeedbackKind, FeedbackService } from './feedback.service';

@Component({
  selector: 'app-feedback-modal',
  standalone: true,
  imports: [FormField, FormRoot, A11yModule, AppIconComponent],
  template: `
    @if (feedback.active(); as dialog) {
      <div class="feedback-backdrop" (click)="dismiss()">
        <section
          class="feedback-modal"
          [attr.role]="dialog.kind === 'confirm' ? 'alertdialog' : 'dialog'"
          aria-modal="true"
          aria-labelledby="feedback-title"
          aria-describedby="feedback-message"
          tabindex="-1" cdkTrapFocus [cdkTrapFocusAutoCapture]="true"
          (click)="$event.stopPropagation()">
          <div class="feedback-heading">
            <span class="feedback-icon" [class]="'feedback-icon feedback-' + dialog.kind">
              <app-icon [name]="iconFor(dialog.kind)" />
            </span>
            <div>
              <p class="eyebrow">{{labelFor(dialog.kind)}}</p>
              <h2 id="feedback-title">{{dialog.title}}</h2>
              <p id="feedback-message">{{dialog.message}}</p>
            </div>
          </div>
          <form [formRoot]="promptForm">
            @if (dialog.kind === 'prompt') {
              <input
                class="feedback-input"
                [type]="dialog.inputType || 'text'"
                [attr.inputmode]="dialog.inputMode || null"
                [placeholder]="dialog.placeholder || ''"
                [formField]="promptForm.value" aria-labelledby="feedback-title" aria-describedby="feedback-message" cdkFocusInitial />
            }
            <div class="feedback-actions">
              @if (dialog.kind === 'confirm' || dialog.kind === 'prompt') {
                <button class="button button-outline" type="button" (click)="dismiss()">Cancelar</button>
              }
              <button class="button button-primary" type="submit" [disabled]="promptForm().invalid()">
                {{actionLabel(dialog)}}
              </button>
            </div>
          </form>
        </section>
      </div>
    }
  `,
  styles: [`
    :host {
      display: contents;
    }
  `]
})
export class FeedbackModalComponent {
  readonly feedback = inject(FeedbackService);
  readonly promptModel = signal({value: ''});
  readonly promptForm = form(this.promptModel, schema => {
    required(schema.value, {when: () => this.feedback.active()?.kind === 'prompt'});
    validate(schema.value, ({value}) => this.feedback.active()?.kind === 'prompt' && !String(value() ?? '').trim() ? {kind: 'blank', message: 'Ingrese un valor.'} : null);
  }, {submission: {action: async () => { const dialog = this.feedback.active(); if (dialog) this.accept(dialog); }}});

  constructor() {
    effect(() => {
      if (this.feedback.active()) untracked(() => this.promptForm().reset({value: ''}));
    });
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.feedback.active()) this.dismiss();
  }

  dismiss() { this.feedback.dismiss(); }
  accept(dialog: FeedbackDialog) { this.feedback.accept(dialog.kind === 'prompt' ? String(this.promptModel().value ?? '').trim() : undefined); }

  iconFor(kind: FeedbackKind): AppIconName {
    if (kind === 'success') return 'success';
    if (kind === 'error') return 'error';
    if (kind === 'warning' || kind === 'confirm') return 'warning';
    return 'info';
  }

  labelFor(kind: FeedbackKind) {
    if (kind === 'success') return 'COMPLETADO';
    if (kind === 'error') return 'ATENCIÓN';
    if (kind === 'warning' || kind === 'confirm') return 'CONFIRMAR';
    return 'INFORMACIÓN';
  }

  actionLabel(dialog: FeedbackDialog) {
    if (dialog.kind === 'confirm') return 'Confirmar';
    if (dialog.kind === 'prompt') return 'Continuar';
    return 'Entendido';
  }
}
