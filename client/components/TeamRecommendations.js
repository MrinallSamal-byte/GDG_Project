'use client';

import { useState, useEffect } from 'react';
import { recommendationApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function TeamRecommendations({ eventId }) {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('teams');

    useEffect(() => {
        if (!user) { setLoading(false); return; }
        recommendationApi.get(eventId).then((res) => {
            setData(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [eventId, user]);

    if (!user) {
        return (
            <div className="text-center py-8 text-gray-500">
                <p>Login to see AI-powered team recommendations.</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex justify-center py-8">
                <div className="animate-spin w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full" />
            </div>
        );
    }

    if (!data) return null;

    const { teamRecommendations, userRecommendations } = data;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <span className="text-2xl">🤖</span>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">AI Team Recommendations</h3>
            </div>

            <div className="flex gap-2">
                <button onClick={() => setActiveTab('teams')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'teams' ? 'bg-indigo-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                        }`}>
                    Teams ({teamRecommendations?.length || 0})
                </button>
                <button onClick={() => setActiveTab('users')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'users' ? 'bg-indigo-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                        }`}>
                    People ({userRecommendations?.length || 0})
                </button>
            </div>

            {activeTab === 'teams' && (
                <div className="space-y-3">
                    {teamRecommendations?.map((rec, idx) => (
                        <div key={rec.team.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-indigo-600">#{idx + 1}</span>
                                        <h4 className="font-semibold text-gray-800 dark:text-white">{rec.team.teamName}</h4>
                                    </div>
                                    <p className="text-sm text-gray-500 mt-1">
                                        Led by {rec.team.leader.fullName} • {rec.team.memberCount}/{rec.team.maxMembers} members
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5 bg-green-50 dark:bg-green-900/30 px-3 py-1 rounded-full">
                                    <span className="text-green-600 dark:text-green-400 text-sm font-bold">{rec.matchScore}</span>
                                    <span className="text-green-500 text-xs">match</span>
                                </div>
                            </div>

                            {/* Members tech stacks */}
                            <div className="mt-3 flex flex-wrap gap-1">
                                {rec.team.members.flatMap((m) =>
                                    m.techStacks.map((t) => (
                                        <span key={`${m.name}-${t}`} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">{t}</span>
                                    ))
                                )}
                            </div>

                            {/* Reasons */}
                            {rec.reasons?.length > 0 && (
                                <div className="mt-3 space-y-1">
                                    {rec.reasons.map((r, i) => (
                                        <p key={i} className="text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                                            <span>✓</span> {r}
                                        </p>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                    {teamRecommendations?.length === 0 && (
                        <p className="text-gray-500 text-center py-4">No team recommendations available yet.</p>
                    )}
                </div>
            )}

            {activeTab === 'users' && (
                <div className="space-y-3">
                    {userRecommendations?.map((rec, idx) => (
                        <div key={rec.user.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex items-center gap-4">
                            <span className="text-sm font-bold text-gray-400 w-6">#{idx + 1}</span>
                            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center flex-shrink-0">
                                {rec.user.profilePicture ? (
                                    <img src={rec.user.profilePicture} alt="" className="w-full h-full object-cover rounded-full" />
                                ) : (
                                    <span className="text-sm font-bold text-indigo-600">{rec.user.fullName?.charAt(0)}</span>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-800 dark:text-white">{rec.user.fullName}</p>
                                <p className="text-sm text-gray-500">{rec.user.collegeName}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {rec.user.techStacks?.slice(0, 4).map((ts) => (
                                        <span key={ts.id} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">{ts.techName}</span>
                                    ))}
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-green-600 font-bold text-sm">{rec.matchScore}</span>
                                <p className="text-xs text-gray-400">match</p>
                            </div>
                        </div>
                    ))}
                    {userRecommendations?.length === 0 && (
                        <p className="text-gray-500 text-center py-4">No user recommendations available yet.</p>
                    )}
                </div>
            )}
        </div>
    );
}
