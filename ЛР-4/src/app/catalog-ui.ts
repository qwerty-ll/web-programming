import { Location } from '@angular/common';
import { Component, Directive, ElementRef, HostListener, Injectable, computed, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';

const prefix = 'lr4-catalog-';
const pageSizes = [3, 6, 12, 24] as const;

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(prefix + key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {
    return;
  }
}

@Injectable({ providedIn: 'root' })
export class CatalogUi {
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly mainPage = signal(1);
  private readonly savedPage = signal(1);
  readonly layout = signal<'grid' | 'list'>(read('layout') === 'list' ? 'list' : 'grid');
  readonly size = signal(this.initialSize());
  readonly query = signal(this.readQuery());
  private searchOpener: HTMLElement | undefined;
  private returnTarget: { path: string; id: string; x: number; y: number } | undefined;
  readonly recent = signal(this.initialHistory());
  readonly draft = signal('');

  page(saved: boolean): number {
    return (saved ? this.savedPage : this.mainPage)();
  }

  setPage(saved: boolean, page: number): void {
    (saved ? this.savedPage : this.mainPage).set(page);
  }

  changeSize(size: number): void {
    if (!pageSizes.some(option => option === size)) return;
    this.size.set(size);
    this.mainPage.set(1);
    this.savedPage.set(1);
    write('page-size', size);
  }

  changeLayout(layout: 'grid' | 'list'): void {
    this.layout.set(layout);
    write('layout', layout);
  }

  setQuery(query: string): void {
    if (query === this.query()) return;
    this.query.set(query);
    this.mainPage.set(1);
    try {
      sessionStorage.setItem(prefix + 'query', query);
    } catch {
      return;
    }
  }

  remember(query: string): void {
    const term = query.trim();
    if (!term) return;
    const normalized = term.toLocaleLowerCase('ru');
    const history = [term, ...this.recent().filter(item => item.toLocaleLowerCase('ru') !== normalized)].slice(0, 5);
    this.recent.set(history);
    write('recent', history);
  }

  clearHistory(): void {
    this.recent.set([]);
    write('recent', []);
  }

  openSearch(opener: HTMLElement): void {
    const dialog = document.querySelector<HTMLDialogElement>('.search-dialog');
    const field = dialog?.querySelector<HTMLInputElement>('input');
    if (!dialog || !field || dialog.open) return;
    this.searchOpener = opener;
    dialog.returnValue = '';
    this.draft.set(this.query());
    field.value = this.query();
    dialog.showModal();
    field.focus();
    field.select();
  }

  restoreSearchFocus(result: string): void {
    const opener = this.searchOpener;
    this.searchOpener = undefined;
    if (result !== 'search' && opener?.isConnected) opener.focus({ preventScroll: true });
  }

  async showSearchResults(query: string): Promise<void> {
    this.setQuery(query);
    this.setPage(false, 1);
    this.remember(query);
    if (!document.querySelector('catalog-search') && !await this.router.navigateByUrl('/')) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const summary = document.getElementById('catalog-search-summary');
      summary?.focus({ preventScroll: true });
      summary?.scrollIntoView({ block: 'start' });
    }));
  }

  focusAfterRemoval(button: HTMLButtonElement, headingId: string): void {
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-save-toggle]'));
    const index = buttons.indexOf(button);
    const next = buttons[index + 1] ?? buttons[index - 1];
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (button.isConnected) return;
      const fallback = document.querySelector<HTMLElement>('[data-save-toggle]') ?? document.getElementById(headingId);
      (next?.isConnected ? next : fallback)?.focus();
    }));
  }

  rememberReturn(event: MouseEvent, path: string, id: string): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    this.returnTarget = { path, id, x: window.scrollX, y: window.scrollY };
  }

  restoreFocus(path: string): void {
    const target = this.returnTarget;
    if (target?.path !== path) return;
    this.returnTarget = undefined;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const link = document.getElementById('catalog-card-' + target.id);
      if (!link || this.location.path().split(/[?#]/)[0] !== (path === '/' ? '' : path)) return;
      window.scrollTo(target.x, target.y);
      link.focus({ preventScroll: true });
    }));
  }

  back(): void {
    const from = this.location.getState() as { catalogFrom?: string } | null;
    if (from?.catalogFrom === '/' || from?.catalogFrom === '/favorites') {
      this.location.back();
    } else {
      void this.router.navigateByUrl('/');
    }
  }

  private readQuery(): string {
    try {
      return (sessionStorage.getItem(prefix + 'query') ?? '').slice(0, 100);
    } catch {
      return '';
    }
  }

  private initialSize(): number {
    const value = read('page-size');
    return pageSizes.find(size => size === value) ?? 6;
  }

  private initialHistory(): string[] {
    const value = read('recent');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && !!item.trim()).slice(0, 5) : [];
  }
}

@Directive({ selector: 'details[dismissiblePanel]' })
export class DismissiblePanel {
  private readonly element = inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;

  @HostListener('document:pointerdown', ['$event'])
  protected outsidePointer(event: Event): void {
    if (this.element.open && !event.composedPath().includes(this.element)) this.element.open = false;
  }

  @HostListener('focusout', ['$event'])
  protected outsideFocus(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (this.element.open && next instanceof Node && !this.element.contains(next)) this.element.open = false;
  }

  @HostListener('keydown.escape', ['$event'])
  protected escape(event: Event): void {
    if (!this.element.open) return;
    event.preventDefault();
    event.stopPropagation();
    this.element.open = false;
    this.element.querySelector('summary')?.focus();
  }
}

@Component({
  selector: 'catalog-search',
  template: `
    <div class="catalog-search-control">
      <button #searchLaunch class="catalog-search-trigger" type="button" aria-haspopup="dialog" aria-controls="catalog-search-dialog"
        (click)="ui.openSearch(searchLaunch)">
        <span class="search-symbol" aria-hidden="true"></span>
        <span class="search-trigger-text">
          <span>{{ ui.query() ? 'Запрос' : 'Поиск' }}</span>
          <span>{{ ui.query() || placeholder() }}</span>
        </span>
      </button>
      @if (ui.query()) {
        <button type="button" class="catalog-clear-query" aria-label="Очистить текущий запрос"
          (click)="ui.setQuery(''); searchLaunch.focus()">×</button>
      }
    </div>
  `
})
export class CatalogSearch {
  readonly placeholder = input.required<string>();
  protected readonly ui = inject(CatalogUi);
}

interface SearchEntry {
  title: string;
  terms: string;
}

@Component({
  selector: 'catalog-search-dialog',
  template: `
    <dialog #panel id="catalog-search-dialog" class="search-dialog" aria-labelledby="search-dialog-title"
      (keydown.escape)="$event.preventDefault(); panel.close()"
      (click)="closeFromBackdrop(panel, $event)" (close)="ui.restoreSearchFocus(panel.returnValue)">
      <div class="search-surface">
        <div class="search-dialog-header">
          <h2 id="search-dialog-title">{{ title() }}</h2>
          <button type="button" class="search-close" aria-label="Закрыть поиск" (click)="panel.close()">×</button>
        </div>
        <form class="search-dialog-form" role="search" (submit)="$event.preventDefault(); apply(panel, field.value)">
          <div class="dialog-search-field">
            <label for="catalog-search-input" class="search-field-label">{{ placeholder() }}</label>
            <div class="search-input-wrap">
              <span class="search-symbol" aria-hidden="true"></span>
              <input #field id="catalog-search-input" type="text" role="searchbox" inputmode="search" enterkeyhint="search"
                autocomplete="off" spellcheck="false" autofocus maxlength="100" [value]="ui.draft()" (input)="ui.draft.set(field.value)">
              @if (ui.draft().length) {
                <button type="button" class="search-clear-input" aria-label="Очистить запрос" (click)="clearDraft(field)">×</button>
              }
            </div>
          </div>
          <button type="submit" class="search-submit">{{ ui.draft().trim() ? 'Найти' : 'Показать всё' }}</button>
        </form>

        <div class="search-feedback" aria-live="polite">
          @if (ui.draft().trim() && !matches().length) {
            <p><strong>Ничего не найдено</strong><br>По запросу «{{ ui.draft().trim() }}» совпадений нет. Попробуйте другое слово.</p>
          }
        </div>

        @if (suggestions().length) {
          <section aria-labelledby="search-suggestions-title" class="search-group">
            <h3 id="search-suggestions-title">Подсказки</h3>
            <ul>
              @for (term of suggestions(); track term) {
                <li><button type="button" (click)="apply(panel, term)">{{ term }} <span aria-hidden="true">↗</span></button></li>
              }
            </ul>
          </section>
        }

        @if (ui.recent().length) {
          <section aria-labelledby="search-recent-title" class="search-group">
            <div class="search-group-header">
              <h3 id="search-recent-title">Недавние запросы</h3>
              <button type="button" class="search-clear" (click)="ui.clearHistory(); field.focus()">Очистить</button>
            </div>
            <ul>
              @for (term of ui.recent(); track term) {
                <li><button type="button" (click)="apply(panel, term)">{{ term }} <span aria-hidden="true">↗</span></button></li>
              }
            </ul>
          </section>
        }
      </div>
    </dialog>
  `
})
export class CatalogSearchDialog {
  readonly entries = input.required<readonly SearchEntry[]>();
  readonly placeholder = input.required<string>();
  readonly title = input.required<string>();
  protected readonly ui = inject(CatalogUi);
  protected readonly matches = computed(() => {
    const query = this.ui.draft().trim().toLocaleLowerCase('ru');
    if (!query) return [];
    return [...new Set(this.entries()
      .filter(item => item.terms.toLocaleLowerCase('ru').includes(query))
      .map(item => item.title))].slice(0, 4);
  });

  protected readonly suggestions = computed(() =>
    this.ui.draft().trim().toLocaleLowerCase('ru') === this.ui.query().trim().toLocaleLowerCase('ru') ? [] : this.matches());

  protected closeFromBackdrop(panel: HTMLDialogElement, event: MouseEvent): void {
    if (event.target === panel) panel.close();
  }

  protected clearDraft(field: HTMLInputElement): void {
    this.ui.draft.set('');
    field.value = '';
    field.focus();
  }

  protected apply(panel: HTMLDialogElement, query: string): void {
    panel.close('search');
    void this.ui.showSearchResults(query.trim());
  }
}

@Component({
  selector: 'catalog-display',
  template: `
    <div class="catalog-display">
      <div class="layout-switch" role="group" aria-label="Вид карточек">
        <button type="button" [attr.aria-pressed]="ui.layout() === 'grid'" (click)="ui.changeLayout('grid')">Сетка</button>
        <button type="button" [attr.aria-pressed]="ui.layout() === 'list'" (click)="ui.changeLayout('list')">Список</button>
      </div>
      <label>На странице
        <select #size (change)="ui.changeSize(+size.value)">
          @for (option of sizes; track option) { <option [value]="option" [selected]="option === ui.size()">{{ option }}</option> }
        </select>
      </label>
    </div>
  `
})
export class CatalogDisplay {
  protected readonly ui = inject(CatalogUi);
  protected readonly sizes = pageSizes;
}

@Component({
  selector: 'catalog-pagination',
  template: `
    @if (pages() > 1) {
      <div class="catalog-pagination" role="group" aria-label="Страницы результатов">
        <button type="button" [disabled]="page() === 1" (click)="change.emit(page() - 1)" aria-label="Предыдущая страница">←</button>
        <label class="page-picker">Страница
          <select #selected (change)="change.emit(+selected.value)" aria-label="Номер страницы">
            @for (number of numbers(); track number) { <option [value]="number" [selected]="number === page()">{{ number }}</option> }
          </select>
          из {{ pages() }}
        </label>
        <button type="button" [disabled]="page() === pages()" (click)="change.emit(page() + 1)" aria-label="Следующая страница">→</button>
      </div>
    }
  `
})
export class CatalogPagination {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  readonly change = output<number>();

  protected numbers(): number[] {
    return Array.from({ length: this.pages() }, (_, i) => i + 1);
  }
}
