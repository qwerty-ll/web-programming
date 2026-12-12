import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { App, EventDetail, Listing, NotFound } from './app/app';

bootstrapApplication(App, {
  providers: [
    provideRouter([
      { path: '', component: Listing, title: 'Афиша Костромы' },
      { path: 'events/:id', component: EventDetail, title: 'Событие — Афиша Костромы' },
      { path: 'plans', component: Listing, data: { saved: true }, title: 'Мои планы — Афиша Костромы' },
      { path: '**', component: NotFound, title: 'Страница не найдена — Афиша Костромы' }
    ], withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }))
  ]
}).catch(error => console.error(error));
