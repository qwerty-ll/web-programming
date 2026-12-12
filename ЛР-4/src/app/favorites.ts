import { Injectable, computed, signal } from '@angular/core';
import { Walk, walks } from './walks';

const storageKey = 'kostroma-walks-favorites';

@Injectable({ providedIn: 'root' })
export class Favorites {
  private readonly dates = signal(this.read());
  private timer?: ReturnType<typeof setTimeout>;
  readonly saved = computed(() => walks.filter(walk => this.has(walk.id)));
  readonly lastAdded = signal<Walk | null>(null);

  has(id: string): boolean {
    return this.dates()[id] !== undefined;
  }

  addedAt(id: string): number | undefined {
    return this.dates()[id];
  }

  toggle(id: string): void {
    const next = { ...this.dates() };
    if (this.has(id)) {
      delete next[id];
      if (this.lastAdded()?.id === id) this.dismissToast();
    } else {
      const walk = walks.find(item => item.id === id);
      if (!walk) return;
      next[id] = Date.now();
      this.dismissToast();
      this.lastAdded.set(walk);
      this.timer = setTimeout(() => this.dismissToast(), 6000);
    }
    this.dates.set(next);
    this.store(next);
  }

  dismissToast(): void {
    clearTimeout(this.timer);
    this.lastAdded.set(null);
  }

  private store(dates: Record<string, number>): void {
    try {
      localStorage.setItem(storageKey, JSON.stringify(dates));
    } catch {
      return;
    }
  }

  private read(): Record<string, number> {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (Array.isArray(stored)) {
        const now = Date.now();
        const dates = Object.fromEntries(walks.filter(walk => stored.includes(walk.id)).map(walk => [walk.id, now]));
        this.store(dates);
        return dates;
      }
      if (!stored || typeof stored !== 'object') return {};
      const entries = stored as Record<string, unknown>;
      return Object.fromEntries(walks.flatMap(walk => {
        const date = entries[walk.id];
        return typeof date === 'number' && Number.isFinite(date) && date > 0 ? [[walk.id, date]] : [];
      }));
    } catch {
      return {};
    }
  }
}
