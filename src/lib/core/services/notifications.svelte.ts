/**
 * Simple in-app toast notifications, ported from the Angular app's NotificationService.
 * The toast list is reactive state (Angular's BehaviorSubject); the list is replaced, never mutated.
 * Each toast is removed AUTO_DISMISS_MS after it is shown, or at once by dismiss(id).
 */
export type ToastType = 'success' | 'info' | 'error';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

export class NotificationStore {
  static readonly AUTO_DISMISS_MS = 4000;

  toasts: Toast[] = $state([]);

  private nextId = 1;

  show(message: string, type: ToastType = 'success'): number {
    const toast: Toast = { id: this.nextId++, message, type };
    this.toasts = [...this.toasts, toast];
    setTimeout(() => this.dismiss(toast.id), NotificationStore.AUTO_DISMISS_MS);
    return toast.id;
  }

  dismiss(id: number): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }
}

/** The one store the app shares, as Angular's root-provided service. */
export const notifications = new NotificationStore();
