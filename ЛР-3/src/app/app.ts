import { CatalogDisplay, CatalogPagination, CatalogSearch, CatalogSearchDialog, CatalogUi } from './catalog-ui';
import { Component, Injectable, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catalogPeriod, categories, CityEvent, eventDate, eventPrice, events, runsDuring, weekend } from './events';
import { Icon } from './icon';
import { Plans } from './plans';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, CatalogSearchDialog],
  template: `
    <a class="skip" href="#main-content">Перейти к содержимому</a>
    <header class="site-header">
      <div class="shell header-content">
        <a class="brand" routerLink="/" aria-label="Афиша Костромы — главная">
          <span class="brand-mark" aria-hidden="true">✳</span>
          <span>Афиша <span class="brand-city">Костромы</span></span>
        </a>
        <nav class="main-nav" aria-label="Главное меню">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"
            ariaCurrentWhenActive="page">События</a>
          <a routerLink="/plans" routerLinkActive="active" ariaCurrentWhenActive="page">
            <app-icon name="bookmark"></app-icon> Мои планы
            @if (plans.saved().length) {
              <span class="nav-count">{{ plans.saved().length }}</span>
            }
          </a>
        </nav>

        <div class="header-actions">
          <button #searchLaunch class="header-action quick-search" type="button" aria-label="Поиск" aria-haspopup="dialog" aria-controls="catalog-search-dialog" (click)="catalog.openSearch(searchLaunch)">
            <span class="search-symbol" aria-hidden="true"></span><span class="action-label">Поиск</span>
          </button>
          <a class="header-action quick-saved" routerLink="/plans" routerLinkActive="active"
            ariaCurrentWhenActive="page" aria-label="Мои планы"><span class="saved-symbol" aria-hidden="true">☆</span></a>
        </div>
      </div>
    </header>
    <catalog-search-dialog title="Поиск событий" placeholder="Название, площадка или категория" [entries]="searchEntries"></catalog-search-dialog>
    <main id="main-content" tabindex="-1"><router-outlet></router-outlet></main>
    <footer class="site-footer">
      <p class="shell photo-credit">
        Фото Сусанинской площади: <a href="https://commons.wikimedia.org/wiki/File:Пожарная_каланча,_Сусанинская_площадь,_Кострома.jpg">Леонид Гольденберг</a> ·
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
      </p>
    </footer>
  `
})
export class App {
  protected readonly searchEntries = events.map(event => ({ title: event.title, terms: `${event.title} ${event.venue} ${event.category}` }));
  protected readonly catalog = inject(CatalogUi);
  protected readonly plans = inject(Plans);
}

@Component({
  selector: 'event-card',
  imports: [RouterLink, Icon],
  template: `
    <article class="event-card">
      <div class="card-media">
        <img [class.poster-image]="event().poster" [src]="'images/' + event().image" alt="" width="800" height="500" loading="lazy">
        <span class="category-label" [attr.data-category]="event().category">{{ event().category }}</span>
        <button class="save-icon" type="button" [class.is-saved]="plans.has(event().id)"
          [attr.aria-pressed]="plans.has(event().id)"
          [attr.aria-label]="'Сохранить в мои планы: ' + event().title + ' · ' + formatDate(event())"
          (click)="toggleSaved($event)" data-save-toggle>
          <app-icon name="bookmark"></app-icon>
        </button>
      </div>
      <div class="card-content">
        <p class="event-date">
          <time [attr.datetime]="event().endDate ?? event().date">{{ formatDate(event()) }}</time>
          @if (event().time; as time) { · <time [attr.datetime]="time">{{ time }}</time> }
        </p>
        <h3><a [routerLink]="['/events', event().id]" [state]="{ catalogFrom: returnTo() }"
          [id]="'catalog-card-' + event().id" (click)="catalog.rememberReturn($event, returnTo(), event().id)">{{ event().title }}</a></h3>
        <p class="venue"><app-icon name="pin"></app-icon>{{ event().venue }}</p>
        <p class="card-price">{{ formatPrice(event().price) }}</p>
      </div>
    </article>
  `
})
export class EventCard {
  readonly event = input.required<CityEvent>();
  readonly returnTo = input.required<string>();
  protected readonly catalog = inject(CatalogUi);
  protected readonly plans = inject(Plans);
  protected readonly formatDate = eventDate;
  protected readonly formatPrice = eventPrice;

  protected toggleSaved(event: MouseEvent): void {
    const id = this.event().id;
    if (this.returnTo() === '/plans' && this.plans.has(id) && event.currentTarget instanceof HTMLButtonElement) {
      this.catalog.focusAfterRemoval(event.currentTarget, 'plans-title');
    }
    this.plans.toggle(id);
  }
}

@Injectable({ providedIn: 'root' })
class ListingState {
  readonly category = signal<CityEvent['category'] | ''>('');
  readonly date = signal('');
  readonly range = signal<'all' | 'weekend'>('all');

  reset(): void {
    this.category.set('');
    this.date.set('');
    this.range.set('all');
  }
}

@Component({
  selector: 'app-listing',
  imports: [EventCard, Icon, RouterLink, CatalogSearch, CatalogDisplay, CatalogPagination],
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
      afterNextRender(() => this.ui.restoreFocus(this.savedOnly() ? '/plans' : '/'));
    }
  }

  protected jumpToCatalog(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const heading = document.getElementById('events-title');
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
  private readonly plans = inject(Plans);
  protected readonly savedOnly = computed(() => this.routeData()['saved'] === true);
  protected readonly categories = categories;
  protected readonly period = catalogPeriod;
  protected readonly category = this.filterState.category;
  protected readonly query = this.ui.query;
  protected readonly date = this.filterState.date;
  protected readonly range = this.filterState.range;

  protected readonly results = computed(() => {
    const source = this.savedOnly() ? this.plans.saved() : events;
    const query = this.query().trim().toLocaleLowerCase('ru-RU');
    const category = this.category();
    const date = this.date();
    const weekendOnly = this.range() === 'weekend';

    return source.filter(event => {
      const searchable = `${event.title} ${event.venue} ${event.category}`.toLocaleLowerCase('ru-RU');
      return this.savedOnly() || ((!category || event.category === category)
        && (!date || runsDuring(event, date))
        && (!weekendOnly || runsDuring(event, weekend.start, weekend.end))
        && searchable.includes(query));
    });
  });

  protected chooseRange(range: 'all' | 'weekend'): void {
    this.ui.setPage(false, 1);
    this.range.set(range);
    this.date.set('');
  }

  protected chooseDate(date: string): void {
    this.range.set('all');
    this.ui.setPage(false, 1);
    this.date.set(date);
  }

  protected chooseCategory(category: CityEvent['category'] | ''): void {
    this.category.set(category);
    this.ui.setPage(false, 1);
  }

  protected readonly hasFilters = computed(() => !!(this.category() || this.date() || this.range() !== 'all'));

  protected resetFilters(): void {
    this.filterState.reset();
    this.ui.setPage(false, 1);
    document.getElementById('events-title')?.focus({ preventScroll: true });
  }

  protected clearSearch(): void {
    this.ui.setQuery('');
    document.querySelector<HTMLElement>('.catalog-search-trigger')?.focus({ preventScroll: true });
  }

}

@Component({
  selector: 'app-event-detail',
  imports: [RouterLink, Icon],
  templateUrl: './event-detail.html'
})
export class EventDetail {
  constructor() {
    afterNextRender(() => document.getElementById('detail-title')?.focus({ preventScroll: true }));
  }

  protected readonly ui = inject(CatalogUi);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  protected readonly event = computed(() => events.find(item => item.id === this.params().get('id')));
  protected readonly plans = inject(Plans);
  protected readonly formatDate = eventDate;
  protected readonly formatPrice = eventPrice;
}

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="shell interior">
      <div class="empty-state">
        <h1>Страница не найдена</h1>
        <p>Загляните в афишу, чтобы выбрать событие.</p>
        <a class="button button-dark" routerLink="/">К событиям</a>
      </div>
    </section>
  `
})
export class NotFound {}
