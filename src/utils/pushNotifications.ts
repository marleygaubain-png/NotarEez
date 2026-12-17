const PUSH_PREF_KEY = 'notareez_push_alerts_enabled';

export function isWebsitePushSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getWebsitePushPermission(): NotificationPermission | 'unsupported' {
  if (!isWebsitePushSupported()) return 'unsupported';
  return window.Notification.permission;
}

export function getWebsitePushOptIn(): boolean {
  try {
    return localStorage.getItem(PUSH_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setWebsitePushOptIn(enabled: boolean): void {
  try {
    localStorage.setItem(PUSH_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export async function requestWebsitePushPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isWebsitePushSupported()) return 'unsupported';
  try {
    const result = await window.Notification.requestPermission();
    if (result === 'granted') {
      setWebsitePushOptIn(true);
    }
    return result;
  } catch {
    return window.Notification.permission;
  }
}

export function sendWebsitePushNotification(params: {
  title: string;
  body: string;
  tag?: string;
  onClick?: () => void;
}): boolean {
  if (!isWebsitePushSupported()) return false;
  if (window.Notification.permission !== 'granted') return false;
  if (!getWebsitePushOptIn()) return false;

  try {
    const notif = new window.Notification(params.title, {
      body: params.body,
      tag: params.tag,
      icon: '/assets/aistudio/Gemini_Generated_Image_1eecddad95dd2b62_f33fd82c.png',
      badge: '/assets/aistudio/Gemini_Generated_Image_1eecddad95dd2b62_f33fd82c.png',
    });
    if (params.onClick) {
      notif.onclick = () => {
        window.focus();
        params.onClick?.();
        notif.close();
      };
    }
    return true;
  } catch {
    return false;
  }
}
