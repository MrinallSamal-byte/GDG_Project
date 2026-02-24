import { io } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const getSocket = () => {
    if (socket && socket.connected) return socket;

    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

    if (!token) return null;

    socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
        console.log('Socket connected');
    });

    socket.on('connect_error', (err) => {
        console.error('Socket connection error:', err.message);
    });

    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

export const joinEventRoom = (eventId) => {
    const s = getSocket();
    if (s) s.emit('joinEventRoom', eventId);
};

export const leaveEventRoom = (eventId) => {
    const s = getSocket();
    if (s) s.emit('leaveEventRoom', eventId);
};

export const joinTeamChat = (teamId) => {
    const s = getSocket();
    if (s) s.emit('joinTeamChat', teamId);
};

export const leaveTeamChat = (teamId) => {
    const s = getSocket();
    if (s) s.emit('leaveTeamChat', teamId);
};

export const sendSocketMessage = (teamId, content) => {
    const s = getSocket();
    if (s) s.emit('sendMessage', { teamId, content });
};

export const emitTyping = (teamId, isTyping) => {
    const s = getSocket();
    if (s) s.emit('typing', { teamId, isTyping });
};
