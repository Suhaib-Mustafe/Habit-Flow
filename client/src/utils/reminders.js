import { api } from '../api/client.js';

function decodeApplicationServerKey(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = window.atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export async function registerReminderDevice() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Push reminders are not supported by this browser. Install Habit Flow as a PWA or use a supported browser.');
  }
  if (Notification.permission !== 'granted') {
    throw new Error('Allow notifications in your browser or Android settings, then try again.');
  }
  await navigator.serviceWorker.register('/service-worker.js');
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const { publicKey } = await api.reminders.vapidPublicKey();
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeApplicationServerKey(publicKey),
    });
  }
  await api.reminders.saveSubscription(subscription.toJSON());
}
