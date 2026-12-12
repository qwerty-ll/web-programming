import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { App, Listing, NotFound, WalkDetail } from './app/app';

bootstrapApplication(App, {
  providers: [
    provideRouter([
      { path: '', component: Listing, title: 'Кострома пешком' },
      { path: 'walks/:id', component: WalkDetail, title: 'Маршрут · Кострома пешком' },
      { path: 'favorites', component: Listing, data: { saved: true }, title: 'Избранное · Кострома пешком' },
      { path: '**', component: NotFound, title: 'Страница не найдена · Кострома пешком' }
    ], withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }))
  ]
}).catch(error => console.error(error));
