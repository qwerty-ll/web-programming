import { Injectable, signal } from '@angular/core';
import { walks } from './walks';

const storageKey = 'kostroma-walks-progress';

@Injectable({ providedIn: 'root' })
export class Progress {
  private readonly visited = signal(this.read());

  has(walkId: string, stop: string): boolean {
    return this.visited()[walkId]?.includes(stop) ?? false;
  }

  count(walkId: string): number {
    return this.visited()[walkId]?.length ?? 0;
  }

  toggle(walkId: string, stop: string): void {
    const current = this.visited()[walkId] ?? [];
    const next = this.has(walkId, stop) ? current.filter(name => name !== stop) : [...current, stop];
    this.store({ ...this.visited(), [walkId]: next });
  }

  reset(walkId: string): void {
    this.store({ ...this.visited(), [walkId]: [] });
  }

  private store(value: Record<string, string[]>): void {
    this.visited.set(value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      return;
    }
  }

  private read(): Record<string, string[]> {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
      const stored = value as Record<string, unknown>;
      return Object.fromEntries(walks.map(walk => {
        const stops = stored[walk.id];
        return [walk.id, Array.isArray(stops) ? walk.stops.filter(stop => stops.includes(stop.name)).map(stop => stop.name) : []];
      }));
    } catch {
      return {};
    }
  }
}
