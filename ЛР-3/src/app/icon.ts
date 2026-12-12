import { Component, input } from '@angular/core';

@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      @switch (name()) {
        @case ('bookmark') { <path d="M6 5h12v15l-6-4-6 4z"/> }
        @case ('pin') { <path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/> }
        @case ('search') { <circle cx="10.8" cy="10.8" r="5.8"/><path d="m15 15 4 4"/> }
        @case ('calendar') { <rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/> }
        @case ('clock') { <circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/> }
        @case ('ticket') { <path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM15 7v2m0 2v2m0 2v2"/> }
      }
    </svg>
  `,
  styles: `:host { display: inline-flex; width: 1.15em; height: 1.15em; flex: none; } svg { width: 100%; height: 100%; }`
})
export class Icon {
  readonly name = input.required<string>();
}
