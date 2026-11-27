// OS notifications. Whether to show one is decided by the controller.
import { Notification } from 'electron';
import type { BrainEffect } from '../core/types';
import type { Logger } from './logger';

/** Held so a click still reaches us after garbage collection would have run. */
const open = new Set<Notification>();
const KEEP = 10;

export function showNotification(effect: BrainEffect, onClick: () => void, logger: Logger): void {
  try {
    if (!Notification.isSupported()) return;
    const notification = new Notification({ title: effect.title, body: effect.body });
    notification.on('click', () => {
      open.delete(notification);
      onClick();
    });
    notification.on('close', () => open.delete(notification));
    open.add(notification);
    for (const old of open) {
      if (open.size <= KEEP) break;
      open.delete(old);
    }
    notification.show();
  } catch (error) {
    logger.error('notification failed', error);
  }
}
