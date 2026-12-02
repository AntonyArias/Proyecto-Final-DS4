import { Injectable, signal } from '@angular/core';

export type FeedbackKind = 'confirm' | 'error' | 'info' | 'prompt' | 'success' | 'warning' | 'select';
type NoticeKind = Exclude<FeedbackKind, 'confirm' | 'prompt' | 'select'>;

export interface FeedbackDialog {
  kind: FeedbackKind;
  title: string;
  message: string;
  inputType?: 'text' | 'number';
  inputMode?: 'text' | 'numeric';
  placeholder?: string;
  options?: {value: string; label: string}[];
}

interface PendingDialog {
  dialog: FeedbackDialog;
  resolve?: (result: boolean | string | null) => void;
}

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  readonly active = signal<FeedbackDialog | null>(null);
  private current: PendingDialog | null = null;
  private readonly queue: PendingDialog[] = [];

  success(title: string, message: string) { this.notify('success', title, message); }
  error(message: string, title = 'Ocurrió un error') { this.notify('error', title, message); }
  info(title: string, message: string) { this.notify('info', title, message); }
  warning(title: string, message: string) { this.notify('warning', title, message); }

  confirm(title: string, message: string): Promise<boolean> {
    return this.request({ kind: 'confirm', title, message }).then(result => result === true);
  }

  prompt(
    title: string,
    message: string,
    options: Pick<FeedbackDialog, 'inputType' | 'inputMode' | 'placeholder'> = {}
  ): Promise<string | null> {
    return this.request({ kind: 'prompt', title, message, ...options }).then(result => typeof result === 'string' ? result : null);
  }

  select(title: string, message: string, options: {value: string; label: string}[]): Promise<string | null> {
    return this.request({kind: 'select', title, message, options}).then(result => typeof result === 'string' ? result : null);
  }

  dismiss() {
    const kind = this.current?.dialog.kind;
    this.finish(kind === 'confirm' ? false : null);
  }

  accept(value?: string) {
    const kind = this.current?.dialog.kind;
    this.finish(kind === 'confirm' ? true : kind === 'prompt' || kind === 'select' ? value ?? null : null);
  }

  private notify(kind: NoticeKind, title: string, message: string) {
    const dialog = { kind, title, message };
    const duplicate = [this.current, ...this.queue].some(item =>
      item?.dialog.kind === kind && item.dialog.title === title && item.dialog.message === message
    );
    if (!duplicate) this.enqueue({ dialog });
  }

  private request(dialog: FeedbackDialog): Promise<boolean | string | null> {
    return new Promise(resolve => this.enqueue({ dialog, resolve }));
  }

  private enqueue(request: PendingDialog) {
    if (this.current) {
      this.queue.push(request);
      return;
    }
    this.setCurrent(request);
  }

  private setCurrent(request: PendingDialog) {
    this.current = request;
    this.active.set(request.dialog);
  }

  private finish(result: boolean | string | null) {
    const completed = this.current;
    const next = this.queue.shift();
    this.current = null;
    this.active.set(null);
    completed?.resolve?.(result);
    if (next) this.setCurrent(next);
  }
}
