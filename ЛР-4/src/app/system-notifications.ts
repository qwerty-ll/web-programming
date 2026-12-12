import { Injectable, signal } from '@angular/core';

const reminderTag = 'kostroma-walk-reminder';

@Injectable({ providedIn: 'root' })
export class SystemNotifications {
  readonly permission = signal(this.readPermission());
  readonly enabling = signal(false);
  readonly status = signal('');
  private localReminder: Notification | undefined;

  refresh(): void {
    this.permission.set(this.readPermission());
  }

  async enable(): Promise<void> {
    this.refresh();
    if (this.permission() !== 'default' || this.enabling()) return;
    this.enabling.set(true);
    this.status.set('');
    try {
      this.permission.set(await Notification.requestPermission());
      if (this.permission() === 'granted') await this.test();
    } catch {
      this.status.set('Браузер не смог открыть запрос разрешения.');
    } finally {
      this.enabling.set(false);
    }
  }

  async test(): Promise<void> {
    const sent = await this.show(
      'Кострома пешком',
      'Системные напоминания включены.',
      '/favorites',
      'kostroma-walk-test'
    );
    this.status.set(sent
      ? 'Проверочное уведомление отправлено. Если баннера нет, проверьте Центр уведомлений и настройки macOS.'
      : 'Браузер не смог показать уведомление. Проверьте разрешение сайта в настройках браузера.');
  }

  remind(title: string, body: string, path: string): Promise<boolean> {
    return this.show(title, body, path, reminderTag);
  }

  async clearReminder(): Promise<void> {
    this.localReminder?.close();
    this.localReminder = undefined;
    if (!isSecureContext || !('serviceWorker' in navigator)) return;
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration?.active) return;
      const notifications = await registration.getNotifications({ tag: reminderTag });
      notifications.forEach(notification => notification.close());
    } catch {
      return;
    }
  }

  private readPermission(): NotificationPermission | 'unsupported' {
    return isSecureContext && 'Notification' in window ? Notification.permission : 'unsupported';
  }

  private async show(title: string, body: string, path: string, tag: string): Promise<boolean> {
    this.refresh();
    if (this.permission() !== 'granted') return false;
    const options = { body, tag, icon: '/icons/icon-192.png', renotify: true, data: { path } };
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration?.active && typeof registration.showNotification === 'function') {
          await registration.showNotification(title, options);
          return true;
        }
      } catch {
      }
    }

    try {
      const notification = new Notification(title, options);
      notification.onclick = () => {
        notification.close();
        window.focus();
        window.location.assign(path);
      };
      if (tag === reminderTag) {
        this.localReminder?.close();
        this.localReminder = notification;
      }
      return true;
    } catch {
      return false;
    }
  }
}
