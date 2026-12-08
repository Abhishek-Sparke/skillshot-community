'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { subscribeUnreadChat } from '../../lib/unread-chat-store';

export default function MobileDock({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();
  const [unreadChat, setUnreadChat] = useState(0);

  useEffect(() => {
    if (!signedIn || typeof window === 'undefined') return;
    const mobileQuery = window.matchMedia('(max-width: 768px)');
    let unsubscribe = () => {};

    const sync = () => {
      unsubscribe();
      unsubscribe = mobileQuery.matches
        ? subscribeUnreadChat(setUnreadChat, true)
        : () => {};
    };

    sync();
    mobileQuery.addEventListener('change', sync);
    return () => {
      mobileQuery.removeEventListener('change', sync);
      unsubscribe();
    };
  }, [signedIn]);

  const isHome = pathname === '/';
  const isCommunity = pathname?.startsWith('/community') || pathname?.startsWith('/shots');
  const isUpload = pathname === '/upload';
  const isChats = pathname?.startsWith('/chats') || pathname?.startsWith('/discussions');
  const isProfile = pathname?.startsWith('/profile') || pathname?.startsWith('/users') || pathname?.startsWith('/settings');

  return (
    <nav className="mobileFloatingDock" aria-label="Mobile Navigation Dock">
      <div className="mobileDockPill">
        <Link
          href="/"
          className={`dockItem ${isHome ? 'active' : ''}`}
          aria-label="Home"
        >
          <span className="dockIcon">🏠</span>
          <span className="dockLabel">Home</span>
        </Link>

        <Link
          href="/community"
          className={`dockItem ${isCommunity ? 'active' : ''}`}
          aria-label="Explore Community"
        >
          <span className="dockIcon">🧭</span>
          <span className="dockLabel">Explore</span>
        </Link>

        <Link
          href="/upload"
          className={`dockItem dockUploadBtn ${isUpload ? 'active' : ''}`}
          aria-label="Upload Skillshot"
        >
          <span className="dockUploadPlus">＋</span>
        </Link>

        <Link
          href="/chats"
          className={`dockItem ${isChats ? 'active' : ''}`}
          aria-label="Chats & Discussions"
        >
          <span className="dockIconWrap">
            <span className="dockIcon">💬</span>
            {unreadChat > 0 && (
              <span className="dockUnreadBadge">{unreadChat > 9 ? '9+' : unreadChat}</span>
            )}
          </span>
          <span className="dockLabel">Chat</span>
        </Link>

        <Link
          href="/profile"
          className={`dockItem ${isProfile ? 'active' : ''}`}
          aria-label="Profile and Settings"
        >
          <span className="dockIcon">👤</span>
          <span className="dockLabel">Profile</span>
        </Link>
      </div>
    </nav>
  );
}
