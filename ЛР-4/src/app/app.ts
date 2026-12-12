import { CatalogDisplay, CatalogPagination, CatalogSearch, CatalogSearchDialog, CatalogUi, DismissiblePanel } from './catalog-ui';
import { Component, Injectable, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Favorites } from './favorites';
import { Progress } from './progress';
import { Reminders } from './reminders';
import { Walk, themes, walks } from './walks';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, DismissiblePanel, CatalogSearchDialog],
  template: `
    <a class="skip" href="#main-content">Перейти к содержимому</a>
    <header class="site-header">
      <div class="shell header-content">
        <a class="brand" routerLink="/"><span class="brand-mark" aria-hidden="true">↗</span> <span class="brand-name">Кострома пешком</span></a>
        <nav class="main-nav" aria-label="Основное меню">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Маршруты</a>
          <a routerLink="/favorites" routerLinkActive="active" ariaCurrentWhenActive="page">
            Избранное @if (favorites.saved().length) { <span class="count">{{ favorites.saved().length }}</span> }
          </a>
        </nav>

        <div class="header-actions">
          <button #searchLaunch class="header-action quick-search" type="button" aria-label="Поиск" aria-haspopup="dialog" aria-controls="catalog-search-dialog" (click)="catalog.openSearch(searchLaunch)">
            <span class="search-symbol" aria-hidden="true"></span><span class="action-label">Поиск</span>
          </button>
          <a class="header-action quick-saved" routerLink="/favorites" routerLinkActive="active"
            ariaCurrentWhenActive="page" aria-label="Избранное"><span class="saved-symbol" aria-hidden="true">☆</span></a>

          <details #notificationPanel class="notification-menu" dismissiblePanel (toggle)="reminders.refresh()">
            <summary #notificationToggle class="header-action" [attr.aria-label]="'Напоминания: ' + reminders.due().length">
              <span class="bell-symbol" aria-hidden="true"></span>
              @if (reminders.due().length) { <span class="notification-count" aria-hidden="true">{{ reminders.due().length }}</span> }
            </summary>
            <section class="notification-panel" aria-labelledby="notification-title">
              <h2 id="notification-title">Напоминания</h2>
              <div class="notification-settings">
                @switch (reminders.system.permission()) {
                  @case ('default') {
                    <button class="notification-setting" type="button" [disabled]="reminders.system.enabling()" (click)="reminders.system.enable()">
                      Включить системные уведомления
                    </button>
                  }
                  @case ('granted') {
                    <span>Системные уведомления включены</span>
                    <button class="notification-setting" type="button" (click)="reminders.system.test()">Проверить</button>
                  }
                  @case ('denied') { <p>Разрешить системные уведомления можно в настройках сайта в браузере.</p> }
                  @default { <p>Системные уведомления недоступны в этом режиме браузера.</p> }
                }
                <p class="notification-status" role="status">{{ reminders.system.status() }}</p>
              </div>
              @for (walk of reminders.due(); track walk.id) {
                <article class="notification-item">
                  <h3>{{ walk.title }}</h3>
                  <p>{{ progress.count(walk.id) ? 'Ты начал прогулку. Остались непройденные остановки.' : 'Сохранённый маршрут ещё не начат.' }}</p>
                  <div class="notification-actions">
                    <a [routerLink]="['/walks', walk.id]" (click)="notificationPanel.open = false">
                      {{ progress.count(walk.id) ? 'Продолжить' : 'Открыть маршрут' }}
                    </a>
                    <button type="button" (click)="reminders.dismiss(walk.id); notificationToggle.focus()">Скрыть</button>
                  </div>
                </article>
              } @empty {
                <p>Здесь появятся напоминания о незавершённых прогулках.</p>
              }
            </section>
          </details>
        </div>
      </div>
    </header>
    <catalog-search-dialog title="Поиск маршрутов" placeholder="Маршрут или остановка" [entries]="searchEntries"></catalog-search-dialog>
    <main id="main-content" tabindex="-1"><router-outlet></router-outlet></main>
    <aside class="toast-region" aria-live="polite" aria-atomic="true">
      @if (favorites.lastAdded(); as walk) {
        <div class="save-toast">
          <div><strong>Маршрут в избранном</strong><span>{{ walk.title }}</span></div>
          <a routerLink="/favorites" (click)="favorites.dismissToast()">Открыть</a>
          <button type="button" aria-label="Закрыть уведомление" (click)="favorites.dismissToast()">×</button>
        </div>
      } @else if (reminders.toastVisible() && reminders.due().length && !notificationPanel.open) {
        <div class="save-toast reminder-toast">
          <div><strong>Незавершённые прогулки</strong><span>Маршрутов в напоминаниях: {{ reminders.due().length }}</span></div>
          <button class="toast-open" type="button"
            (click)="notificationPanel.open = true; reminders.toastVisible.set(false); notificationToggle.focus()">Открыть</button>
          <button type="button" aria-label="Закрыть уведомление" (click)="reminders.toastVisible.set(false)">×</button>
        </div>
      }
    </aside>
    <footer class="site-footer">
      <div class="shell footer-content">
        <a href="https://www.visit-kostroma.ru/kuda-skhodit/dostoprimechatelnosti/">Туристический портал Костромы</a>
        <p class="photo-credit">
          Фото Сусанинской площади: <a href="https://commons.wikimedia.org/wiki/File:Пожарная_каланча,_Сусанинская_площадь,_Кострома.jpg">Леонид Гольденберг</a> ·
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
        </p>
      </div>
    </footer>
  `
})
export class App {
  protected readonly searchEntries = walks.map(walk => ({ title: walk.title, terms: [walk.title, walk.theme, walk.summary, ...walk.stops.map(stop => stop.name)].join(' ') }));
  protected readonly catalog = inject(CatalogUi);
  protected readonly reminders = inject(Reminders);
  protected readonly progress = inject(Progress);
  protected readonly favorites = inject(Favorites);
}

@Component({
  selector: 'walk-card',
  imports: [RouterLink],
  template: `
    <article class="walk-card" [attr.data-theme]="walk().theme">
      <div class="card-top">
        <span class="theme">{{ walk().theme }}</span>
        <button class="save" type="button" [attr.aria-pressed]="favorites.has(walk().id)"
          [attr.aria-label]="'Избранное: ' + walk().title" (click)="toggleSaved($event)" data-save-toggle>
          <span aria-hidden="true">{{ favorites.has(walk().id) ? '★' : '☆' }}</span>
        </button>
      </div>
      <h3><a [routerLink]="['/walks', walk().id]" [state]="{ catalogFrom: returnTo() }"
          [id]="'catalog-card-' + walk().id" (click)="catalog.rememberReturn($event, returnTo(), walk().id)">{{ walk().title }}</a></h3>
      <p>{{ walk().summary }}</p>
      <div class="route-preview" aria-label="Начало и конец маршрута">
        <span>{{ walk().stops[0].name }}</span>
        <span>{{ walk().stops[walk().stops.length - 1].name }}</span>
      </div>
      <div class="card-meta">
        <span>≈ {{ walk().duration }} мин · {{ walk().stops.length }} остановки</span>
        @if (progress.count(walk().id); as count) {
          <span class="card-progress">{{ count }} из {{ walk().stops.length }} пройдено</span>
        }
      </div>
    </article>
  `
})
export class WalkCard {
  readonly walk = input.required<Walk>();
  readonly returnTo = input.required<string>();
  protected readonly catalog = inject(CatalogUi);
  protected readonly favorites = inject(Favorites);
  protected readonly progress = inject(Progress);

  protected toggleSaved(event: MouseEvent): void {
    const id = this.walk().id;
    if (this.returnTo() === '/favorites' && this.favorites.has(id) && event.currentTarget instanceof HTMLButtonElement) {
      this.catalog.focusAfterRemoval(event.currentTarget, 'listing-title');
    }
    this.favorites.toggle(id);
  }
}

@Injectable({ providedIn: 'root' })
class ListingState {
  readonly theme = signal<Walk['theme'] | ''>('');
  readonly shortOnly = signal(false);

  reset(): void {
    this.theme.set('');
    this.shortOnly.set(false);
  }
}

@Component({
  selector: 'app-listing',
  imports: [RouterLink, WalkCard, CatalogSearch, CatalogDisplay, CatalogPagination],
  templateUrl: './listing.html'
})
export class Listing {
  private readonly filterState = inject(ListingState);
  protected readonly ui = inject(CatalogUi);
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.results().length / this.ui.size())));
  protected readonly page = computed(() => Math.min(this.ui.page(this.savedOnly()), this.pageCount()));
  protected readonly visible = computed(() => {
    const size = this.ui.size();
    const start = (this.page() - 1) * size;
    return this.results().slice(start, start + size);
  });

  constructor() {
    if (inject(Router).currentNavigation()?.trigger === 'popstate') {
      afterNextRender(() => this.ui.restoreFocus(this.savedOnly() ? '/favorites' : '/'));
    }
  }

  protected jumpToCatalog(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const heading = document.getElementById('listing-title');
    if (!heading) return;
    event.preventDefault();
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }

  protected changePage(page: number): void {
    this.ui.setPage(this.savedOnly(), page);
    requestAnimationFrame(() => {
      const results = document.getElementById('catalog-results');
      results?.focus({ preventScroll: true });
      results?.scrollIntoView({ block: 'start' });
    });
  }

  private readonly routeData = toSignal(inject(ActivatedRoute).data, { requireSync: true });
  private readonly favorites = inject(Favorites);
  protected readonly savedOnly = computed(() => this.routeData()['saved'] === true);
  protected readonly themes = themes;
  protected readonly theme = this.filterState.theme;
  protected readonly shortOnly = this.filterState.shortOnly;
  protected readonly results = computed(() => this.savedOnly()
    ? this.favorites.saved()
    : walks.filter(walk => (!this.theme() || walk.theme === this.theme()) && (!this.shortOnly() || walk.duration <= 40)
      && [walk.title, walk.theme, walk.summary, ...walk.stops.map(stop => stop.name)]
        .join(' ').toLocaleLowerCase('ru').includes(this.ui.query().trim().toLocaleLowerCase('ru'))));

  protected chooseTheme(theme: Walk['theme'] | ''): void {
    this.theme.set(theme);
    this.ui.setPage(false, 1);
  }

  protected toggleShort(): void {
    this.shortOnly.update(value => !value);
    this.ui.setPage(false, 1);
  }

  protected readonly hasFilters = computed(() => !!(this.theme() || this.shortOnly()));

  protected resetFilters(): void {
    this.filterState.reset();
    this.ui.setPage(false, 1);
    document.getElementById('listing-title')?.focus({ preventScroll: true });
  }

  protected clearSearch(): void {
    this.ui.setQuery('');
    document.querySelector<HTMLElement>('.catalog-search-trigger')?.focus({ preventScroll: true });
  }

}

@Component({
  selector: 'app-walk-detail',
  templateUrl: './walk-detail.html'
})
export class WalkDetail {
  constructor() {
    afterNextRender(() => document.getElementById('detail-title')?.focus({ preventScroll: true }));
  }

  protected readonly ui = inject(CatalogUi);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  protected readonly walk = computed(() => walks.find(item => item.id === this.params().get('id')));
  protected readonly favorites = inject(Favorites);
  protected readonly progress = inject(Progress);
}

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="shell interior">
      <h1>Страница не найдена</h1>
      <a class="button primary" routerLink="/">К маршрутам</a>
    </section>
  `
})
export class NotFound {}
