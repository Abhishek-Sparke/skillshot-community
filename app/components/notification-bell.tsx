'use client';

import { useEffect, useState, useRef } from 'react';
import NotificationDropdown from './notification-dropdown';

type UnreadListener = (count: number) => void;
const bellListeners = new Set<UnreadListener>();
let sharedUnread: number | null = null;
let bellTimer: ReturnType<typeof setInterval> | null = null;
let bellInflight: Promise<void> | null = null;
let bellEventsBound = false;

async function fetchSharedUnread(force = false) {
  if (!force && typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  if (bellInflight) return bellInflight;

  bellInflight = (async () => {
    try {
      const response = await fetch('/api/notifications', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      if (typeof data.unread === 'number') {
        sharedUnread = data.unread;
        for (const listener of bellListeners) {
          listener(data.unread);
        }
      }
    } catch {
      // Silently ignore network interruptions
    } finally {
      bellInflight = null;
    }
  })();

  return bellInflight;
}

const onBellFocus = () => { void fetchSharedUnread(); };
const onBellUpdated = () => { void fetchSharedUnread(true); };
const onBellVisibility = () => {
  if (document.visibilityState === 'visible') void fetchSharedUnread();
};

function subscribeSharedUnread(listener: UnreadListener) {
  bellListeners.add(listener);
  if (sharedUnread !== null) {
    listener(sharedUnread);
  }
  if (!bellTimer) {
    void fetchSharedUnread();
    bellTimer = setInterval(() => { void fetchSharedUnread(); }, 30_000);
  }
  if (!bellEventsBound && typeof window !== 'undefined') {
    window.addEventListener('focus', onBellFocus);
    window.addEventListener('notifications:updated', onBellUpdated);
    document.addEventListener('visibilitychange', onBellVisibility);
    bellEventsBound = true;
  }

  return () => {
    bellListeners.delete(listener);
    if (bellListeners.size === 0) {
      if (bellTimer) {
        clearInterval(bellTimer);
        bellTimer = null;
      }
      if (bellEventsBound && typeof window !== 'undefined') {
        window.removeEventListener('focus', onBellFocus);
        window.removeEventListener('notifications:updated', onBellUpdated);
        document.removeEventListener('visibilitychange', onBellVisibility);
        bellEventsBound = false;
      }
    }
  };
}

export default function NotificationBell({ initialUnread = 0 }: { initialUnread?: number }) {
  const [unread, setUnread] = useState(sharedUnread ?? initialUnread);
  const [isOpen, setIsOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return subscribeSharedUnread(setUnread);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const toggleDropdown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(prev => !prev);
  };

  return (
    <div ref={bellRef} className="navBellContainer" style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        onClick={toggleDropdown}
        className={`navBellLink ${unread > 0 ? 'hasUnread' : ''} ${isOpen ? 'active' : ''}`}
        aria-label={unread > 0 ? `${unread} unread notifications` : 'Notifications'}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={unread > 0 ? `${unread} unread notifications` : 'Notifications'}
      >
        <span className="navBellIconWrap">
          <svg
            className="navBellIcon"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {unread > 0 && (
            <span className="navBellBadge" aria-hidden="true">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </span>
      </button>

      <NotificationDropdown
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onUnreadChange={count => setUnread(count)}
      />
    </div>
  );
}
