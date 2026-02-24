'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { portfolioApi } from '@/lib/api';

export default function PortfolioPage() {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeSection, setActiveSection] = useState('overview');

    useEffect(() => {
        portfolioApi.get(id).then((res) => {
            setData(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full" />
            </div>
        );
    }

    if (!data) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-500 text-lg">Portfolio not found.</p>
            </div>
        );
    }

    const { user, registrations, certificates, submissions, teamsLed, stats } = data;
    const sections = ['overview', 'events', 'certificates', 'submissions', 'teams'];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-indigo-950">
            {/* Hero Header */}
            <div className="relative bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 py-16">
                <div className="absolute inset-0 bg-black/20" />
                <div className="relative max-w-5xl mx-auto px-4 flex flex-col md:flex-row items-center gap-8">
                    <div className="w-28 h-28 rounded-full border-4 border-white/30 overflow-hidden bg-indigo-400 flex items-center justify-center shadow-2xl">
                        {user.profilePicture ? (
                            <img src={user.profilePicture} alt={user.fullName} className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-4xl text-white font-bold">{user.fullName?.charAt(0)}</span>
                        )}
                    </div>
                    <div className="text-center md:text-left text-white">
                        <h1 className="text-3xl font-bold">{user.fullName}</h1>
                        {user.collegeName && <p className="text-white/80 mt-1">{user.collegeName} {user.branch && `• ${user.branch}`}</p>}
                        {user.bio && <p className="text-white/70 mt-2 max-w-lg">{user.bio}</p>}
                        <div className="flex gap-3 mt-4 justify-center md:justify-start">
                            {user.githubUrl && (
                                <a href={user.githubUrl} target="_blank" rel="noopener noreferrer"
                                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-all backdrop-blur">
                                    GitHub
                                </a>
                            )}
                            {user.linkedinUrl && (
                                <a href={user.linkedinUrl} target="_blank" rel="noopener noreferrer"
                                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-all backdrop-blur">
                                    LinkedIn
                                </a>
                            )}
                            {user.portfolioUrl && (
                                <a href={user.portfolioUrl} target="_blank" rel="noopener noreferrer"
                                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-all backdrop-blur">
                                    Portfolio
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Bar */}
            <div className="max-w-5xl mx-auto px-4 -mt-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { label: 'Events', value: stats.totalEvents, color: 'from-blue-500 to-cyan-400' },
                        { label: 'Certificates', value: stats.totalCertificates, color: 'from-green-500 to-emerald-400' },
                        { label: 'Submissions', value: stats.totalSubmissions, color: 'from-purple-500 to-pink-400' },
                        { label: 'Teams Led', value: stats.teamsLed, color: 'from-orange-500 to-amber-400' },
                    ].map((s) => (
                        <div key={s.label} className={`bg-gradient-to-r ${s.color} rounded-xl p-4 text-white shadow-lg`}>
                            <p className="text-2xl font-bold">{s.value}</p>
                            <p className="text-sm opacity-80">{s.label}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Tech Stacks */}
            {user.techStacks?.length > 0 && (
                <div className="max-w-5xl mx-auto px-4 mt-8">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Tech Stack</h3>
                    <div className="flex flex-wrap gap-2">
                        {user.techStacks.map((ts) => (
                            <span key={ts.id}
                                className={`px-3 py-1.5 rounded-full text-sm font-medium ${ts.proficiency === 'expert' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300' :
                                        ts.proficiency === 'advanced' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' :
                                            ts.proficiency === 'intermediate' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' :
                                                'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                    }`}>
                                {ts.techName} {ts.isPrimary && '★'}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Section Tabs */}
            <div className="max-w-5xl mx-auto px-4 mt-8">
                <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
                    {sections.map((s) => (
                        <button key={s} onClick={() => setActiveSection(s)}
                            className={`px-4 py-2.5 text-sm font-medium capitalize transition-all whitespace-nowrap ${activeSection === s
                                    ? 'text-indigo-600 border-b-2 border-indigo-500'
                                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                                }`}>
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            {/* Content */}
            <div className="max-w-5xl mx-auto px-4 py-8">
                {/* Overview */}
                {activeSection === 'overview' && (
                    <div className="space-y-6">
                        {stats.eventsByCategory && Object.keys(stats.eventsByCategory).length > 0 && (
                            <div>
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Events by Category</h3>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {Object.entries(stats.eventsByCategory).map(([cat, count]) => (
                                        <div key={cat} className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700">
                                            <p className="text-sm text-gray-500 capitalize">{cat.replace(/_/g, ' ')}</p>
                                            <p className="text-xl font-bold text-gray-800 dark:text-white">{count}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {/* Recent activity */}
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Recent Events</h3>
                            <div className="space-y-3">
                                {registrations.slice(0, 5).map((reg) => (
                                    <a key={reg.id} href={`/events/${reg.event.id}`}
                                        className="flex items-center gap-4 bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all">
                                        <div className="w-12 h-12 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
                                            <span className="text-indigo-600 dark:text-indigo-400 text-lg">🏆</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-gray-800 dark:text-white truncate">{reg.event.title}</p>
                                            <p className="text-sm text-gray-500">{reg.event.category?.replace(/_/g, ' ')} • {new Date(reg.event.eventStart).toLocaleDateString()}</p>
                                        </div>
                                        {reg.team && <span className="text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-full">{reg.team.teamName}</span>}
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Events */}
                {activeSection === 'events' && (
                    <div className="grid gap-4 md:grid-cols-2">
                        {registrations.map((reg) => (
                            <a key={reg.id} href={`/events/${reg.event.id}`}
                                className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700 hover:shadow-lg transition-all group">
                                {reg.event.bannerImage && (
                                    <img src={reg.event.bannerImage} alt={reg.event.title} className="w-full h-32 object-cover rounded-lg mb-3" />
                                )}
                                <h4 className="font-semibold text-gray-800 dark:text-white group-hover:text-indigo-600 transition-colors">{reg.event.title}</h4>
                                <p className="text-sm text-gray-500 mt-1">
                                    {reg.event.category?.replace(/_/g, ' ')} • {reg.event.status}
                                </p>
                                {reg.event.eventStart && (
                                    <p className="text-xs text-gray-400 mt-1">{new Date(reg.event.eventStart).toLocaleDateString()}</p>
                                )}
                            </a>
                        ))}
                        {registrations.length === 0 && <p className="text-gray-500 col-span-2">No events participated in yet.</p>}
                    </div>
                )}

                {/* Certificates */}
                {activeSection === 'certificates' && (
                    <div className="grid gap-4 md:grid-cols-2">
                        {certificates.map((cert) => (
                            <div key={cert.id} className="bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-gray-800 dark:to-gray-750 rounded-xl p-5 border border-amber-200 dark:border-amber-800">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-2xl">🎖️</span>
                                        <h4 className="font-semibold text-gray-800 dark:text-white mt-1">{cert.event.title}</h4>
                                        <p className="text-sm text-gray-500 capitalize mt-1">{cert.certificateType} Certificate</p>
                                        <p className="text-xs text-gray-400 mt-1">{new Date(cert.issuedAt).toLocaleDateString()}</p>
                                    </div>
                                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-mono">{cert.uniqueCode}</span>
                                </div>
                            </div>
                        ))}
                        {certificates.length === 0 && <p className="text-gray-500 col-span-2">No certificates earned yet.</p>}
                    </div>
                )}

                {/* Submissions */}
                {activeSection === 'submissions' && (
                    <div className="space-y-4">
                        {submissions.map((sub) => (
                            <div key={sub.id} className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h4 className="font-semibold text-gray-800 dark:text-white">{sub.title}</h4>
                                        <p className="text-sm text-gray-500">{sub.event.title}</p>
                                        {sub.description && <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{sub.description}</p>}
                                    </div>
                                    <span className={`text-xs px-2 py-1 rounded-full capitalize ${sub.status === 'shortlisted' ? 'bg-green-100 text-green-700' :
                                            sub.status === 'reviewed' ? 'bg-blue-100 text-blue-700' :
                                                'bg-gray-100 text-gray-700'
                                        }`}>{sub.status.replace(/_/g, ' ')}</span>
                                </div>
                                <div className="flex gap-3 mt-3">
                                    {sub.repoUrl && <a href={sub.repoUrl} target="_blank" className="text-sm text-indigo-500 hover:underline">Repo</a>}
                                    {sub.demoUrl && <a href={sub.demoUrl} target="_blank" className="text-sm text-indigo-500 hover:underline">Demo</a>}
                                    {sub.linkUrl && <a href={sub.linkUrl} target="_blank" className="text-sm text-indigo-500 hover:underline">Link</a>}
                                </div>
                            </div>
                        ))}
                        {submissions.length === 0 && <p className="text-gray-500">No submissions yet.</p>}
                    </div>
                )}

                {/* Teams */}
                {activeSection === 'teams' && (
                    <div className="grid gap-4 md:grid-cols-2">
                        {teamsLed.map((team) => (
                            <div key={team.id} className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700">
                                <h4 className="font-semibold text-gray-800 dark:text-white">{team.teamName}</h4>
                                <p className="text-sm text-gray-500">{team.event.title}</p>
                                <p className="text-sm text-gray-400 mt-1">{team._count.members} members</p>
                            </div>
                        ))}
                        {teamsLed.length === 0 && <p className="text-gray-500 col-span-2">No teams led yet.</p>}
                    </div>
                )}
            </div>
        </div>
    );
}
