import { Injectable, signal, effect } from '@angular/core';

export type AppTheme = 'light' | 'dark';
export type AppDensity = 'comfortable' | 'compact';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  readonly theme = signal<AppTheme>(this.getStoredTheme());
  readonly density = signal<AppDensity>(this.getStoredDensity());

  constructor() {
    effect(() => {
      const currentTheme = this.theme();
      document.documentElement.setAttribute('data-theme', currentTheme);
      localStorage.setItem('portal_theme', currentTheme);
    });

    effect(() => {
      const currentDensity = this.density();
      document.documentElement.setAttribute('data-density', currentDensity);
      localStorage.setItem('portal_density', currentDensity);
    });
  }

  toggleTheme(): void {
    this.theme.update(t => (t === 'light' ? 'dark' : 'light'));
  }

  toggleDensity(): void {
    this.density.update(d => (d === 'comfortable' ? 'compact' : 'comfortable'));
  }

  private getStoredTheme(): AppTheme {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('portal_theme') as AppTheme;
      if (stored === 'light' || stored === 'dark') return stored;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    }
    return 'light';
  }

  private getStoredDensity(): AppDensity {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('portal_density') as AppDensity;
      if (stored === 'comfortable' || stored === 'compact') return stored;
    }
    return 'comfortable';
  }
}

