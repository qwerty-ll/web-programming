import { Injectable, computed, signal } from '@angular/core';
import { events } from './events';

const storageKey = 'kostroma-afisha-plans';

@Injectable({ providedIn: 'root' })
export class Plans {
  private readonly ids = signal(this.read());
  readonly saved = computed(() => events.filter(event => this.ids().includes(event.id)));

  has(id: string): boolean {
    return this.ids().includes(id);
  }

  toggle(id: string): void {
    const next = this.has(id) ? this.ids().filter(savedId => savedId !== id) : [...this.ids(), id];
    this.ids.set(next);

    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      return;
    }
  }

  private read(): string[] {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      return Array.isArray(value) ? value.filter(id => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }
}
