import { computed, Injectable, signal } from '@angular/core';

type ThemeMode = 'dark' | 'light';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly mode = signal<ThemeMode>('dark');
  readonly isDark = computed(() => this.mode() === 'dark');

  constructor() {
    const savedTheme = localStorage.getItem('forestal.theme');
    this.apply(savedTheme === 'light' ? 'light' : 'dark');
  }

  toggle() {
    this.apply(this.isDark() ? 'light' : 'dark');
  }

  private apply(mode: ThemeMode) {
    this.mode.set(mode);
    document.documentElement.dataset['theme'] = mode;
    localStorage.setItem('forestal.theme', mode);
  }
}
