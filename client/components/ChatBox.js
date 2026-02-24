'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { teamApi } from '../lib/api';
import { joinTeamChat, leaveTeamChat, sendSocketMessage, emitTyping } from '../lib/socket';
import { getSocket } from '../lib/socket';
import { useAuth } from '../context/AuthContext';

export default function ChatBox({ teamId }) {
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [typingUsers, setTypingUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    // Load message history
    useEffect(() => {
        const loadMessages = async () => {
            try {
                const res = await teamApi.getMessages(teamId, { page: 1, limit: 50 });
                setMessages(res.data.messages);
            } catch (err) {
                console.error('Failed to load messages:', err);
            } finally {
                setLoading(false);
            }
        };

        loadMessages();
        joinTeamChat(teamId);

        return () => {
            leaveTeamChat(teamId);
        };
    }, [teamId]);

    // Listen for real-time messages
    useEffect(() => {
        const socket = getSocket();
        if (!socket) return;

        const handleNewMessage = (data) => {
            setMessages((prev) => [...prev, data]);
        };

        const handleTyping = (data) => {
            if (data.userId === user?.id) return;

            if (data.isTyping) {
                setTypingUsers((prev) => {
                    if (prev.find((t) => t.userId === data.userId)) return prev;
                    return [...prev, { userId: data.userId, userName: data.userName }];
                });
            } else {
                setTypingUsers((prev) => prev.filter((t) => t.userId !== data.userId));
            }
        };

        socket.on('newMessage', handleNewMessage);
        socket.on('userTyping', handleTyping);

        return () => {
            socket.off('newMessage', handleNewMessage);
            socket.off('userTyping', handleTyping);
        };
    }, [user]);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = useCallback(async () => {
        const trimmed = newMessage.trim();
        if (!trimmed) return;

        sendSocketMessage(teamId, trimmed);
        setNewMessage('');
        emitTyping(teamId, false);
    }, [newMessage, teamId]);

    const handleInputChange = (e) => {
        setNewMessage(e.target.value);

        // Debounced typing indicator
        emitTyping(teamId, true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            emitTyping(teamId, false);
        }, 2000);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[500px] bg-white rounded-xl border border-surface-200">
            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {messages.length === 0 && (
                    <div className="text-center text-surface-700/50 py-12">
                        <p className="text-lg">No messages yet</p>
                        <p className="text-sm mt-1">Be the first to say something!</p>
                    </div>
                )}

                {messages.map((msg, i) => {
                    const isOwn = msg.senderId === user?.id;
                    const isSystem = msg.messageType === 'system';

                    if (isSystem) {
                        return (
                            <div key={msg.messageId || i} className="text-center">
                                <span className="text-xs text-surface-700/50 bg-surface-50 px-3 py-1 rounded-full">
                                    {msg.content}
                                </span>
                            </div>
                        );
                    }

                    return (
                        <div key={msg.messageId || i} className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}>
                            {/* Avatar */}
                            <div className="flex-shrink-0">
                                {msg.senderAvatar ? (
                                    <img src={msg.senderAvatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                                ) : (
                                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">
                                        {msg.senderName?.charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </div>

                            <div className={`max-w-[70%] ${isOwn ? 'text-right' : ''}`}>
                                <p className={`text-xs mb-0.5 ${isOwn ? 'text-surface-700/50' : 'text-surface-700/70 font-medium'}`}>
                                    {isOwn ? 'You' : msg.senderName}
                                </p>
                                <div className={`inline-block px-3 py-2 rounded-2xl text-sm leading-relaxed ${isOwn
                                        ? 'bg-brand-600 text-white rounded-tr-sm'
                                        : 'bg-surface-100 text-surface-800 rounded-tl-sm'
                                    }`}>
                                    {msg.content}
                                </div>
                                <p className="text-[10px] text-surface-700/40 mt-0.5">
                                    {msg.timestamp
                                        ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                        : ''}
                                </p>
                            </div>
                        </div>
                    );
                })}

                {/* Typing indicator */}
                {typingUsers.length > 0 && (
                    <div className="text-xs text-surface-700/50 italic">
                        {typingUsers.map((t) => t.userName).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input area */}
            <div className="border-t border-surface-200 px-4 py-3 flex items-center gap-2">
                <input
                    type="text"
                    value={newMessage}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message..."
                    className="input-field flex-1 !py-2 !rounded-full"
                />
                <button
                    onClick={handleSend}
                    disabled={!newMessage.trim()}
                    className="p-2.5 bg-brand-600 text-white rounded-full hover:bg-brand-700 disabled:opacity-40 transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
