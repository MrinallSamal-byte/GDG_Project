'use client';

import { useState, useEffect } from 'react';
import { discussionApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function DiscussionPanel({ eventId }) {
    const { user } = useAuth();
    const [threads, setThreads] = useState([]);
    const [selectedThread, setSelectedThread] = useState(null);
    const [newThreadTitle, setNewThreadTitle] = useState('');
    const [newThreadContent, setNewThreadContent] = useState('');
    const [replyContent, setReplyContent] = useState('');
    const [showNewThread, setShowNewThread] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadThreads();
    }, [eventId]);

    const loadThreads = async () => {
        try {
            const res = await discussionApi.getThreads(eventId);
            setThreads(res.data.threads);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const openThread = async (threadId) => {
        try {
            const res = await discussionApi.getThread(threadId);
            setSelectedThread(res.data.thread);
        } catch (err) {
            console.error(err);
        }
    };

    const handleCreateThread = async (e) => {
        e.preventDefault();
        if (!newThreadTitle.trim() || !newThreadContent.trim()) return;
        try {
            await discussionApi.createThread(eventId, {
                title: newThreadTitle,
                content: newThreadContent,
            });
            setNewThreadTitle('');
            setNewThreadContent('');
            setShowNewThread(false);
            loadThreads();
        } catch (err) {
            console.error(err);
        }
    };

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyContent.trim() || !selectedThread) return;
        try {
            await discussionApi.createReply(selectedThread.id, { content: replyContent });
            setReplyContent('');
            openThread(selectedThread.id);
        } catch (err) {
            console.error(err);
        }
    };

    const handlePin = async (threadId) => {
        try {
            await discussionApi.togglePin(threadId);
            loadThreads();
            if (selectedThread?.id === threadId) openThread(threadId);
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-8">
                <div className="animate-spin w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full" />
            </div>
        );
    }

    // Thread detail view
    if (selectedThread) {
        return (
            <div className="space-y-4">
                <button onClick={() => setSelectedThread(null)}
                    className="text-indigo-500 hover:text-indigo-700 text-sm flex items-center gap-1">
                    ← Back to discussions
                </button>

                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700">
                    <div className="flex items-start justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                {selectedThread.isPinned && <span className="text-amber-500">📌</span>}
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">{selectedThread.title}</h3>
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                                <div className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center">
                                    <span className="text-xs font-bold text-indigo-600">{selectedThread.author?.fullName?.charAt(0)}</span>
                                </div>
                                <span className="text-sm text-gray-500">{selectedThread.author?.fullName}</span>
                                <span className="text-xs text-gray-400">{new Date(selectedThread.createdAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 mt-4 whitespace-pre-wrap">{selectedThread.content}</p>
                </div>

                {/* Replies */}
                <div className="space-y-3">
                    <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {selectedThread.replies?.length || 0} Replies
                    </h4>
                    {selectedThread.replies?.map((reply) => (
                        <div key={reply.id} className="bg-gray-50 dark:bg-gray-750 rounded-lg p-4 border-l-3 border-indigo-300">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-5 h-5 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center">
                                    <span className="text-xs font-bold text-indigo-600">{reply.author?.fullName?.charAt(0)}</span>
                                </div>
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{reply.author?.fullName}</span>
                                <span className="text-xs text-gray-400">{new Date(reply.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{reply.content}</p>
                        </div>
                    ))}
                </div>

                {/* Reply form */}
                {user && (
                    <form onSubmit={handleReply} className="flex gap-2">
                        <input value={replyContent} onChange={(e) => setReplyContent(e.target.value)}
                            placeholder="Write a reply..."
                            className="flex-1 rounded-lg border border-gray-200 dark:border-gray-600 px-4 py-2.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                        <button type="submit" disabled={!replyContent.trim()}
                            className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all">
                            Reply
                        </button>
                    </form>
                )}
            </div>
        );
    }

    // Thread list view
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Discussion Forum</h3>
                {user && (
                    <button onClick={() => setShowNewThread(!showNewThread)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-all">
                        {showNewThread ? 'Cancel' : '+ New Thread'}
                    </button>
                )}
            </div>

            {/* New thread form */}
            {showNewThread && (
                <form onSubmit={handleCreateThread} className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700 space-y-3">
                    <input value={newThreadTitle} onChange={(e) => setNewThreadTitle(e.target.value)}
                        placeholder="Thread title"
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-600 px-4 py-2.5 bg-white dark:bg-gray-900 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500" />
                    <textarea value={newThreadContent} onChange={(e) => setNewThreadContent(e.target.value)}
                        placeholder="What would you like to discuss?"
                        rows={4}
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-600 px-4 py-2.5 bg-white dark:bg-gray-900 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 resize-none" />
                    <button type="submit" disabled={!newThreadTitle.trim() || !newThreadContent.trim()}
                        className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all">
                        Post Thread
                    </button>
                </form>
            )}

            {/* Thread list */}
            <div className="space-y-2">
                {threads.map((thread) => (
                    <button key={thread.id} onClick={() => openThread(thread.id)}
                        className="w-full text-left bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 hover:shadow-md hover:border-indigo-200 transition-all">
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                <span className="text-sm font-bold text-indigo-600">{thread.author?.fullName?.charAt(0)}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    {thread.isPinned && <span className="text-amber-500 text-sm">📌</span>}
                                    <h4 className="font-medium text-gray-800 dark:text-white truncate">{thread.title}</h4>
                                </div>
                                <p className="text-sm text-gray-500 mt-0.5">{thread.author?.fullName} • {new Date(thread.createdAt).toLocaleDateString()}</p>
                            </div>
                            <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 px-2 py-1 rounded-full">
                                {thread._count?.replies || 0} replies
                            </span>
                        </div>
                    </button>
                ))}
                {threads.length === 0 && (
                    <p className="text-gray-500 text-center py-8">No discussions yet. Start the first one!</p>
                )}
            </div>
        </div>
    );
}
