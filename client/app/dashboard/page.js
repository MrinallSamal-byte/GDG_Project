'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { dashboardApi, userApi } from '../../lib/api';
import TechStackBadge from '../../components/TechStackBadge';

const sidebarItems = [
    { key: 'events', label: 'My Events', icon: '📅' },
    { key: 'teams', label: 'My Teams', icon: '👥' },
    { key: 'requests', label: 'Pending Requests', icon: '📨' },
    { key: 'notifications', label: 'Notifications', icon: '🔔' },
    { key: 'profile', label: 'My Profile', icon: '👤' },
];

export default function DashboardPage() {
    const { user, isAuthenticated, loading: authLoading, updateUser } = useAuth();
    const { notifications, unreadCount, markAsRead } = useSocket();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'events');
    const [myEvents, setMyEvents] = useState([]);
    const [myTeams, setMyTeams] = useState([]);
    const [pendingRequests, setPendingRequests] = useState({ sentRequests: [], receivedRequests: [] });
    const [profileForm, setProfileForm] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push('/login');
        }
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (!isAuthenticated) return;

        const loadData = async () => {
            try {
                const [eventsRes, teamsRes, requestsRes] = await Promise.all([
                    dashboardApi.getMyEvents(),
                    dashboardApi.getMyTeams(),
                    dashboardApi.getPendingRequests(),
                ]);
                setMyEvents(eventsRes.data.registrations);
                setMyTeams(teamsRes.data.teams);
                setPendingRequests(requestsRes.data);
            } catch (err) {
                console.error('Dashboard load error:', err);
            } finally {
                setLoading(false);
            }
        };

        loadData();

        if (user) {
            setProfileForm({
                fullName: user.fullName || '',
                phone: user.phone || '',
                collegeName: user.collegeName || '',
                branch: user.branch || '',
                yearOfStudy: user.yearOfStudy || '',
                bio: user.bio || '',
                githubUrl: user.githubUrl || '',
                linkedinUrl: user.linkedinUrl || '',
                portfolioUrl: user.portfolioUrl || '',
            });
        }
    }, [isAuthenticated, user]);

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        try {
            const data = {
                ...profileForm,
                yearOfStudy: profileForm.yearOfStudy ? parseInt(profileForm.yearOfStudy) : undefined,
            };
            await userApi.updateProfile(user.id, data);
            updateUser(data);
            alert('Profile updated!');
        } catch (err) {
            alert('Failed to update profile.');
        }
    };

    if (authLoading || loading) {
        return (
            <div className="max-w-6xl mx-auto px-4 py-8">
                <div className="grid grid-cols-4 gap-6">
                    <div className="skeleton h-96" />
                    <div className="col-span-3"><div className="skeleton h-96" /></div>
                </div>
            </div>
        );
    }

    const statusColors = {
        published: 'badge-green',
        ongoing: 'badge-blue',
        completed: 'badge-purple',
        cancelled: 'badge-red',
        draft: 'badge-yellow',
    };

    return (
        <div className="max-w-6xl mx-auto px-4 py-8 page-enter">
            <h1 className="text-2xl font-bold text-surface-900 mb-6">Welcome back, {user?.fullName?.split(' ')[0]} 👋</h1>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Sidebar */}
                <aside className="space-y-1">
                    {sidebarItems.map((item) => (
                        <button
                            key={item.key}
                            onClick={() => setActiveTab(item.key)}
                            className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${activeTab === item.key
                                    ? 'bg-brand-50 text-brand-700'
                                    : 'text-surface-700 hover:bg-surface-100'
                                }`}
                        >
                            <span>{item.icon}</span>
                            {item.label}
                            {item.key === 'requests' && pendingRequests.receivedRequests.length > 0 && (
                                <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                    {pendingRequests.receivedRequests.length}
                                </span>
                            )}
                            {item.key === 'notifications' && unreadCount > 0 && (
                                <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>
                    ))}
                </aside>

                {/* Main Content */}
                <div className="md:col-span-3">
                    {/* My Events */}
                    {activeTab === 'events' && (
                        <div className="animate-fade-in">
                            <h2 className="section-title mb-4">My Registered Events</h2>
                            {myEvents.length > 0 ? (
                                <div className="space-y-3">
                                    {myEvents.map((reg) => (
                                        <Link key={reg.id} href={`/events/${reg.event.id}`} className="card p-4 flex items-center gap-4 block hover:shadow-md transition-shadow">
                                            <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-brand-400 to-accent-400 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                                                {reg.event?.title?.charAt(0)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-semibold text-surface-900 truncate">{reg.event?.title}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className={statusColors[reg.event?.status] || 'badge-blue'}>
                                                        {reg.event?.status}
                                                    </span>
                                                    <span className="text-xs text-surface-700/50">{reg.registrationType}</span>
                                                    {reg.team && <span className="text-xs text-surface-700/50">Team: {reg.team.teamName}</span>}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="card p-8 text-center">
                                    <p className="text-surface-700/50 mb-4">You haven&apos;t registered for any events yet.</p>
                                    <Link href="/" className="btn-primary">Browse Events</Link>
                                </div>
                            )}
                        </div>
                    )}

                    {/* My Teams */}
                    {activeTab === 'teams' && (
                        <div className="animate-fade-in">
                            <h2 className="section-title mb-4">My Teams</h2>
                            {myTeams.length > 0 ? (
                                <div className="space-y-3">
                                    {myTeams.map((team) => (
                                        <Link key={team.teamId} href={`/dashboard/teams/${team.teamId}`} className="card p-4 block hover:shadow-md transition-shadow">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-semibold text-surface-900">{team.teamName}</p>
                                                    <p className="text-sm text-surface-700/60">
                                                        {team.event?.title} · {team.memberCount}/{team.maxMembers} members
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {team.isLeader && <span className="badge-yellow">Leader</span>}
                                                    <span className="badge-blue">{team.roleInTeam}</span>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="card p-8 text-center">
                                    <p className="text-surface-700/50">You&apos;re not part of any teams yet.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Pending Requests */}
                    {activeTab === 'requests' && (
                        <div className="animate-fade-in space-y-6">
                            {pendingRequests.receivedRequests.length > 0 && (
                                <div>
                                    <h2 className="section-title mb-4">Requests Received</h2>
                                    <div className="space-y-3">
                                        {pendingRequests.receivedRequests.map((req) => (
                                            <div key={req.id} className="card p-4 flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">
                                                    {req.user?.fullName?.charAt(0)}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="font-medium text-surface-900">{req.user?.fullName}</p>
                                                    <p className="text-xs text-surface-700/50">Wants to join {req.team?.teamName}</p>
                                                    {req.user?.techStacks?.length > 0 && (
                                                        <div className="flex flex-wrap gap-1 mt-1">
                                                            {req.user.techStacks.slice(0, 4).map((ts) => (
                                                                <TechStackBadge key={ts.id} name={ts.techName} proficiency={ts.proficiency} isPrimary={ts.isPrimary} />
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex gap-2">
                                                    <button className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
                                                        Approve
                                                    </button>
                                                    <button className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200">
                                                        Decline
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {pendingRequests.sentRequests.length > 0 && (
                                <div>
                                    <h2 className="section-title mb-4">Requests Sent</h2>
                                    <div className="space-y-3">
                                        {pendingRequests.sentRequests.map((req) => (
                                            <div key={req.id} className="card p-4 flex items-center justify-between">
                                                <div>
                                                    <p className="font-medium text-surface-900">{req.team?.teamName}</p>
                                                    <p className="text-xs text-surface-700/50">{req.team?.event?.title}</p>
                                                </div>
                                                <span className="badge-yellow">Pending</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {pendingRequests.receivedRequests.length === 0 && pendingRequests.sentRequests.length === 0 && (
                                <div className="card p-8 text-center">
                                    <p className="text-surface-700/50">No pending requests.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Notifications */}
                    {activeTab === 'notifications' && (
                        <div className="animate-fade-in">
                            <h2 className="section-title mb-4">Notifications</h2>
                            {notifications.length > 0 ? (
                                <div className="space-y-2">
                                    {notifications.map((notif, i) => (
                                        <div
                                            key={notif.id || i}
                                            onClick={() => notif.id && markAsRead(notif.id)}
                                            className={`card p-4 cursor-pointer transition-colors ${!notif.isRead ? 'bg-brand-50/50 border-brand-200' : ''}`}
                                        >
                                            <p className="font-medium text-surface-900">{notif.title}</p>
                                            {notif.message && <p className="text-sm text-surface-700/60 mt-1">{notif.message}</p>}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="card p-8 text-center">
                                    <p className="text-surface-700/50">No notifications.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Profile */}
                    {activeTab === 'profile' && (
                        <div className="animate-fade-in">
                            <h2 className="section-title mb-4">Edit Profile</h2>
                            <form onSubmit={handleProfileUpdate} className="card p-6 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-surface-700 mb-1">Full Name</label>
                                        <input
                                            type="text"
                                            value={profileForm.fullName}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1">Phone</label>
                                        <input
                                            type="tel"
                                            value={profileForm.phone}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1">College</label>
                                        <input
                                            type="text"
                                            value={profileForm.collegeName}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, collegeName: e.target.value }))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1">Branch</label>
                                        <input
                                            type="text"
                                            value={profileForm.branch}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, branch: e.target.value }))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1">Year</label>
                                        <select
                                            value={profileForm.yearOfStudy}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, yearOfStudy: e.target.value }))}
                                            className="input-field"
                                        >
                                            <option value="">Select</option>
                                            {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y}st/nd/rd/th Year</option>)}
                                        </select>
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-surface-700 mb-1">Bio</label>
                                        <textarea
                                            value={profileForm.bio}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                                            className="input-field min-h-[80px]"
                                            placeholder="Tell us about yourself"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1">GitHub</label>
                                        <input
                                            type="url"
                                            value={profileForm.githubUrl}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, githubUrl: e.target.value }))}
                                            className="input-field"
                                            placeholder="https://github.com/..."
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1">LinkedIn</label>
                                        <input
                                            type="url"
                                            value={profileForm.linkedinUrl}
                                            onChange={(e) => setProfileForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
                                            className="input-field"
                                            placeholder="https://linkedin.com/in/..."
                                        />
                                    </div>
                                </div>
                                <button type="submit" className="btn-primary py-2.5">Save Changes</button>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
