'use client';

import { useState, useRef, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';

export default function NotificationBell() {
    const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
    const [open, setOpen] = useState(false);
    const panelRef = useRef(null);

    // Close panel when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (panelRef.current && !panelRef.current.contains(e.target)) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={panelRef}>
            <button
                onClick={() => setOpen(!open)}
                className="relative p-2 rounded-lg hover:bg-surface-100 transition-colors"
            >
                <svg className="w-5 h-5 text-surface-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-surface-200 z-50 max-h-96 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-surface-100">
                        <h3 className="font-semibold text-surface-900">Notifications</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllAsRead}
                                className="text-xs text-brand-600 hover:text-brand-700 font-medium"
                            >
                                Mark all as read
                            </button>
                        )}
                    </div>

                    <div className="overflow-y-auto max-h-72">
                        {notifications.length === 0 ? (
                            <div className="px-4 py-8 text-center text-surface-700/50 text-sm">
                                No notifications yet
                            </div>
                        ) : (
                            notifications.slice(0, 15).map((notif, index) => (
                                <div
                                    key={notif.id || index}
                                    onClick={() => notif.id && markAsRead(notif.id)}
                                    className={`px-4 py-3 border-b border-surface-50 cursor-pointer hover:bg-surface-50 transition-colors ${!notif.isRead ? 'bg-brand-50/50' : ''
                                        }`}
                                >
                                    <p className="text-sm font-medium text-surface-900">{notif.title}</p>
                                    {notif.message && (
                                        <p className="text-xs text-surface-700/60 mt-0.5 line-clamp-2">{notif.message}</p>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
