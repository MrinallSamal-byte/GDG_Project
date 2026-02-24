'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getSocket } from '../lib/socket';
import { notificationApi } from '../lib/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
    const { isAuthenticated } = useAuth();
    const [socket, setSocket] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!isAuthenticated) return;

        const s = getSocket();
        setSocket(s);

        // Listen for real-time notifications
        if (s) {
            s.on('notification', (data) => {
                setNotifications((prev) => [data, ...prev]);
                setUnreadCount((prev) => prev + 1);
            });
        }

        return () => {
            if (s) {
                s.off('notification');
            }
        };
    }, [isAuthenticated]);

    // Fetch initial notification count from API
    useEffect(() => {
        if (!isAuthenticated) return;

        const fetchNotifications = async () => {
            try {
                const res = await notificationApi.getAll({ page: 1, limit: 10 });
                setNotifications(res.data.notifications);
                setUnreadCount(res.data.unreadCount);
            } catch {
                // Don't crash the app if notifications fail to load
            }
        };

        fetchNotifications();
    }, [isAuthenticated]);

    const markAsRead = useCallback(async (id) => {
        try {
            await notificationApi.markAsRead(id);
            setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
        } catch {
            // Silently fail
        }
    }, []);

    const markAllAsRead = useCallback(async () => {
        try {
            await notificationApi.markAllAsRead();
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch {
            // Silently fail
        }
    }, []);

    return (
        <SocketContext.Provider
            value={{ socket, notifications, unreadCount, markAsRead, markAllAsRead }}
        >
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
}
