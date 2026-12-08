'use client';

type Listener = (unread: number) => void;

const listeners = new Set<Listener>();
let latestUnread = 0;
let timer: ReturnType<typeof setInterval> | null = null;
let inflight: Promise<void> | null = null;
let unauthorized = false;
let visibilityBound = false;

async function fetchUnread() {
  if (unauthorized) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const res = await fetch('/api/chats/unread', { cache: 'no-store' });
      if (res.status === 401 || res.status === 403) {
        unauthorized = true;
        stopTimer();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      const count = Number(data.unread || 0);
      latestUnread = count;
      for (const listener of listeners) {
        listener(count);
      }
    } catch {
      /* ignore transient network errors */
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible' && listeners.size > 0 && !unauthorized) {
    void fetchUnread();
  }
}

function startPolling() {
  if (timer || unauthorized) return;
  void fetchUnread();
  timer = setInterval(() => {
    void fetchUnread();
  }, 20000);
  if (!visibilityBound && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    visibilityBound = true;
  }
}

function stopTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (visibilityBound && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    visibilityBound = false;
  }
}

export function subscribeUnreadChat(listener: Listener, enabled = true): () => void {
  if (!enabled) {
    return () => undefined;
  }
  unauthorized = false;
  listeners.add(listener);
  listener(latestUnread);
  startPolling();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopTimer();
    }
  };
}
