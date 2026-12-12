import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { Favorites } from './favorites';
import { Progress } from './progress';
import { SystemNotifications } from './system-notifications';

const storageKey = 'kostroma-walks-dismissed-reminders';
const interval = 30_000;
const displayTime = 6_000;

@Injectable({ providedIn: 'root' })
export class Reminders {
  private readonly favorites = inject(Favorites);
  private readonly progress = inject(Progress);
  readonly system = inject(SystemNotifications);
  private readonly now = signal(Date.now());
  private readonly dismissed = signal(this.read());
  private readonly pending = computed(() => this.favorites.saved().flatMap(walk => {
    const added = this.favorites.addedAt(walk.id);
    if (added === undefined || this.dismissed()[walk.id] === added
      || this.progress.count(walk.id) >= walk.stops.length) return [];
    return [{ walk, added }];
  }));
  readonly due = computed(() => this.pending()
    .filter(({ added }) => this.now() - added >= interval)
    .map(({ walk }) => walk));
  readonly toastVisible = signal(false);

  constructor() {
    effect(() => {
      if (!this.due().length) void this.system.clearReminder();
    });

    effect(onCleanup => {
      const pending = this.pending();
      this.toastVisible.set(false);
      if (!pending.length) return;

      const anchor = Math.min(...pending.map(({ added }) => added));
      let tick: ReturnType<typeof setTimeout>;
      let hide: ReturnType<typeof setTimeout> | undefined;
      let cancelled = false;
      const schedule = () => {
        const now = Date.now();
        const elapsed = Math.max(0, now - anchor);
        const next = anchor + (Math.floor(elapsed / interval) + 1) * interval;
        tick = setTimeout(() => {
          this.refresh();
          const due = this.due();
          if (due.length) {
            const walk = due[0];
            const title = due.length === 1 ? walk.title : 'Незавершённые прогулки';
            const body = due.length === 1
              ? 'Сохранённый маршрут ещё не завершён.'
              : 'Незавершённых маршрутов в избранном: ' + due.length;
            void this.system.remind(title, body, due.length === 1 ? '/walks/' + walk.id : '/favorites').then(sent => {
              if (sent || cancelled || document.hidden || !this.due().length) return;
              this.toastVisible.set(true);
              clearTimeout(hide);
              hide = setTimeout(() => this.toastVisible.set(false), displayTime);
            });
          }
          schedule();
        }, Math.max(1, next - now));
      };

      schedule();
      onCleanup(() => {
        cancelled = true;
        clearTimeout(tick);
        clearTimeout(hide);
      });
    });

    const refresh = () => this.refresh();
    document.addEventListener('visibilitychange', refresh);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', refresh));
  }

  refresh(): void {
    this.now.set(Date.now());
    this.system.refresh();
  }

  dismiss(id: string): void {
    const added = this.favorites.addedAt(id);
    if (added === undefined) return;
    const next = { ...this.dismissed(), [id]: added };
    this.dismissed.set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      return;
    }
  }

  private read(): Record<string, number> {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, number> : {};
    } catch {
      return {};
    }
  }
}
