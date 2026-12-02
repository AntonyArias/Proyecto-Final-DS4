import { computed, Injectable, signal } from '@angular/core';

type ThemeMode = 'dark' | 'light';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly mode = signal<ThemeMode>('dark');
  readonly isDark = computed(() => this.mode() === 'dark');

  constructor() {
    let savedTheme: string | null = null;
    try { savedTheme = localStorage.getItem('forestal.theme'); } catch { /* El tema sigue disponible sin persistencia. */ }
    this.apply(savedTheme === 'light' ? 'light' : 'dark');
  }

  toggle() {
    this.apply(this.isDark() ? 'light' : 'dark');
  }

  private apply(mode: ThemeMode) {
    this.mode.set(mode);
    document.documentElement.dataset['theme'] = mode;
    try { localStorage.setItem('forestal.theme', mode); } catch { /* No impedir el arranque si el almacenamiento no esta disponible. */ }
  }
}
