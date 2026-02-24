'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { eventApi, registrationApi, teamApi } from '../../../lib/api';
import { joinEventRoom, leaveEventRoom } from '../../../lib/socket';
import { getSocket } from '../../../lib/socket';
import { useAuth } from '../../../context/AuthContext';
import CountdownTimer from '../../../components/CountdownTimer';
import TechStackBadge from '../../../components/TechStackBadge';

const tabs = ['About', 'Timeline', 'Prizes', 'Participants', 'Judges & Sponsors', 'FAQs', 'Contact'];

export default function EventDetailPage() {
    const { id } = useParams();
    const { user, isAuthenticated } = useAuth();
    const [event, setEvent] = useState(null);
    const [activeTab, setActiveTab] = useState(0);
    const [registrations, setRegistrations] = useState([]);
    const [teams, setTeams] = useState([]);
    const [regCount, setRegCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isRegistered, setIsRegistered] = useState(false);

    useEffect(() => {
        const loadEvent = async () => {
            try {
                const res = await eventApi.getById(id);
                setEvent(res.data.event);
                setRegCount(res.data.event._count?.registrations || 0);

                // Load registrations and teams
                const [regRes, teamsRes] = await Promise.all([
                    registrationApi.getEventRegistrations(id, { page: 1, limit: 20 }),
                    teamApi.getEventTeams(id),
                ]);
                setRegistrations(regRes.data.registrations);
                setTeams(teamsRes.data.teams);

                // Check if current user is registered
                if (user) {
                    const userReg = regRes.data.registrations.find(
                        (r) => r.userId === user.id && r.status !== 'cancelled'
                    );
                    setIsRegistered(!!userReg);
                }
            } catch (err) {
                console.error('Failed to load event:', err);
            } finally {
                setLoading(false);
            }
        };

        loadEvent();
        joinEventRoom(id);

        // Listen for real-time updates
        const socket = getSocket();
        if (socket) {
            socket.on('registrationUpdate', (data) => {
                setRegCount(data.registrationCount);
            });
            socket.on('teamUpdate', () => {
                teamApi.getEventTeams(id).then((res) => setTeams(res.data.teams));
            });
        }

        return () => {
            leaveEventRoom(id);
            if (socket) {
                socket.off('registrationUpdate');
                socket.off('teamUpdate');
            }
        };
    }, [id, user]);

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto px-4 py-8">
                <div className="skeleton h-64 mb-6" />
                <div className="skeleton h-8 w-1/2 mb-4" />
                <div className="skeleton h-4 w-3/4 mb-2" />
                <div className="skeleton h-4 w-2/3" />
            </div>
        );
    }

    if (!event) {
        return (
            <div className="max-w-5xl mx-auto px-4 py-16 text-center">
                <h2 className="text-2xl font-bold text-surface-900">Event Not Found</h2>
                <Link href="/" className="btn-primary mt-4 inline-block">Browse Events</Link>
            </div>
        );
    }

    const progressPercent = event.maxParticipants
        ? Math.min(100, (regCount / event.maxParticipants) * 100)
        : 0;

    return (
        <div className="page-enter">
            {/* Event Header */}
            <div className="relative h-64 md:h-80 bg-gradient-to-br from-brand-600 to-accent-600 overflow-hidden">
                {event.bannerImage && (
                    <img src={event.bannerImage} alt={event.title} className="w-full h-full object-cover opacity-80" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 max-w-5xl mx-auto">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="badge-blue">{event.category?.replace('_', ' ')}</span>
                        <span className="badge-green">{event.mode}</span>
                        {event.hasParticipationCert && <span className="badge-yellow">Certificate</span>}
                    </div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-2">{event.title}</h1>
                    <p className="text-white/70 text-sm">
                        Organized by {event.organizer?.fullName}
                    </p>
                </div>
            </div>

            {/* Registration Bar */}
            <div className="bg-white border-b border-surface-200 sticky top-16 z-40">
                <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                        <div>
                            <p className="text-sm text-surface-700/60">Registration</p>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="w-32 h-2 bg-surface-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-brand-500 to-accent-500 rounded-full transition-all"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>
                                <span className="text-sm font-semibold text-surface-900">
                                    {regCount}{event.maxParticipants ? `/${event.maxParticipants}` : ''} spots
                                </span>
                            </div>
                        </div>
                        {event.registrationEnd && (
                            <div>
                                <p className="text-sm text-surface-700/60 mb-1">Deadline</p>
                                <CountdownTimer deadline={event.registrationEnd} />
                            </div>
                        )}
                    </div>

                    <div>
                        {isRegistered ? (
                            <span className="btn-secondary cursor-default">✓ Already Registered</span>
                        ) : (
                            <Link href={`/events/${id}/register`} className="btn-primary">
                                Register Now
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            {/* Content Tabs */}
            <div className="max-w-5xl mx-auto px-4 py-6">
                <div className="flex overflow-x-auto gap-1 border-b border-surface-200 mb-6">
                    {tabs.map((tab, i) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(i)}
                            className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === i
                                    ? 'border-brand-600 text-brand-600'
                                    : 'border-transparent text-surface-700/60 hover:text-surface-700'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Tab: About */}
                {activeTab === 0 && (
                    <div className="space-y-6 animate-fade-in">
                        <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: event.description || '<p>No description provided.</p>' }} />

                        {event.eligibility && (
                            <div className="card p-5">
                                <h3 className="font-semibold text-surface-900 mb-2">Eligibility</h3>
                                <p className="text-surface-700">{event.eligibility}</p>
                            </div>
                        )}

                        {event.rules && (
                            <div className="card p-5">
                                <h3 className="font-semibold text-surface-900 mb-2">Rules & Guidelines</h3>
                                <div className="text-surface-700" dangerouslySetInnerHTML={{ __html: event.rules }} />
                            </div>
                        )}
                    </div>
                )}

                {/* Tab: Timeline */}
                {activeTab === 1 && (
                    <div className="animate-fade-in">
                        {event.rounds && event.rounds.length > 0 ? (
                            <div className="relative">
                                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-surface-200" />
                                <div className="space-y-8">
                                    {event.rounds.map((round, i) => (
                                        <div key={round.id} className="relative pl-12">
                                            <div className="absolute left-2.5 top-1 w-3 h-3 rounded-full bg-brand-500 border-2 border-white shadow" />
                                            <div className="card p-5">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="badge-blue">Round {round.roundNumber}</span>
                                                    <h4 className="font-semibold text-surface-900">{round.roundName}</h4>
                                                </div>
                                                {round.description && <p className="text-surface-700 text-sm mt-2">{round.description}</p>}
                                                {round.startDate && (
                                                    <p className="text-xs text-surface-700/50 mt-2">
                                                        {new Date(round.startDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                                                        {round.endDate && ` — ${new Date(round.endDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}`}
                                                    </p>
                                                )}
                                                {round.eliminationCriteria && (
                                                    <p className="text-xs text-red-600 mt-1">Elimination: {round.eliminationCriteria}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <p className="text-center text-surface-700/50 py-8">No timeline details available yet.</p>
                        )}
                    </div>
                )}

                {/* Tab: Prizes */}
                {activeTab === 2 && (
                    <div className="animate-fade-in">
                        {event.prizes && event.prizes.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {event.prizes.map((prize, i) => (
                                    <div key={prize.id} className={`card p-6 text-center ${i === 0 ? 'border-2 border-yellow-400 bg-yellow-50/50' : ''}`}>
                                        <div className="text-3xl mb-2">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏆'}</div>
                                        <p className="font-semibold text-surface-700/70 text-sm mb-1">{prize.position}</p>
                                        <p className="text-2xl font-bold text-surface-900">₹{Number(prize.prizeAmount).toLocaleString()}</p>
                                        {prize.prizeDescription && (
                                            <p className="text-xs text-surface-700/50 mt-1">{prize.prizeDescription}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-center text-surface-700/50 py-8">Prize details will be announced soon.</p>
                        )}

                        <div className="flex gap-4 mt-6">
                            {event.hasParticipationCert && (
                                <div className="card p-4 flex items-center gap-3">
                                    <span className="text-2xl">📜</span>
                                    <div>
                                        <p className="font-semibold text-surface-900">Participation Certificate</p>
                                        <p className="text-xs text-surface-700/50">All participants will receive a certificate</p>
                                    </div>
                                </div>
                            )}
                            {event.hasMeritCert && (
                                <div className="card p-4 flex items-center gap-3">
                                    <span className="text-2xl">🏅</span>
                                    <div>
                                        <p className="font-semibold text-surface-900">Merit Certificate</p>
                                        <p className="text-xs text-surface-700/50">Top performers will be recognized</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Tab: Participants */}
                {activeTab === 3 && (
                    <div className="animate-fade-in space-y-6">
                        <div className="flex items-center gap-4">
                            <span className="text-sm text-surface-700/70">
                                <strong className="text-surface-900">{regCount}</strong> registered
                            </span>
                            <span className="badge-green">Live</span>
                        </div>

                        {/* Teams with open spots */}
                        {teams.filter((t) => t.isOpen).length > 0 && (
                            <div>
                                <h3 className="font-semibold text-surface-900 mb-3">Teams with Open Spots</h3>
                                <div className="grid gap-3">
                                    {teams.filter((t) => t.isOpen).map((team) => (
                                        <div key={team.id} className="card p-4 flex items-center justify-between">
                                            <div>
                                                <p className="font-semibold text-surface-900">{team.teamName}</p>
                                                <p className="text-sm text-surface-700/60">
                                                    {team._count?.members || team.members?.length}/{team.maxMembers} members
                                                    {' · Leader: '}{team.leader?.fullName}
                                                </p>
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {(team.techStacks || []).slice(0, 5).map((ts, i) => (
                                                        <span key={i} className="badge-blue text-[10px]">{ts}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            {isAuthenticated && !isRegistered && (
                                                <Link href={`/events/${id}/register?teamId=${team.id}`} className="btn-secondary text-sm py-1.5 px-3">
                                                    Join
                                                </Link>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Looking for team */}
                        {registrations.filter((r) => r.lookingForTeam).length > 0 && (
                            <div>
                                <h3 className="font-semibold text-surface-900 mb-3">Looking for a Team</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {registrations.filter((r) => r.lookingForTeam).map((reg) => (
                                        <div key={reg.id} className="card p-4 flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">
                                                {reg.user?.fullName?.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-medium text-surface-900">{reg.user?.fullName}</p>
                                                <p className="text-xs text-surface-700/50">{reg.user?.collegeName}</p>
                                                {reg.preferredRole && <span className="badge-purple text-[10px] mt-1">{reg.preferredRole}</span>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* All participants */}
                        <div>
                            <h3 className="font-semibold text-surface-900 mb-3">All Participants</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {registrations.map((reg) => (
                                    <div key={reg.id} className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-surface-50">
                                        <div className="w-8 h-8 rounded-full bg-surface-200 flex items-center justify-center text-xs font-semibold text-surface-700">
                                            {reg.user?.fullName?.charAt(0)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-surface-900 truncate">{reg.user?.fullName}</p>
                                            <p className="text-xs text-surface-700/50 truncate">{reg.user?.collegeName}</p>
                                        </div>
                                        {reg.team && (
                                            <span className="badge-blue text-[10px]">{reg.team.teamName}</span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab: Judges & Sponsors */}
                {activeTab === 4 && (
                    <div className="animate-fade-in space-y-8">
                        {event.judges && event.judges.length > 0 && (
                            <div>
                                <h3 className="font-semibold text-surface-900 mb-4">Judges & Mentors</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {event.judges.map((judge) => (
                                        <div key={judge.id} className="card p-5 text-center">
                                            <div className="w-20 h-20 rounded-full bg-surface-200 mx-auto mb-3 overflow-hidden">
                                                {judge.photo ? (
                                                    <img src={judge.photo} alt={judge.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-surface-700/30">
                                                        {judge.name?.charAt(0)}
                                                    </div>
                                                )}
                                            </div>
                                            <p className="font-semibold text-surface-900">{judge.name}</p>
                                            {judge.designation && <p className="text-sm text-surface-700/60">{judge.designation}</p>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {event.sponsors && event.sponsors.length > 0 && (
                            <div>
                                <h3 className="font-semibold text-surface-900 mb-4">Sponsors & Partners</h3>
                                <div className="flex flex-wrap items-center gap-6">
                                    {event.sponsors.map((sponsor) => (
                                        <a
                                            key={sponsor.id}
                                            href={sponsor.websiteUrl || '#'}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="card p-4 flex items-center gap-3 hover:shadow-md transition-shadow"
                                        >
                                            {sponsor.logo ? (
                                                <img src={sponsor.logo} alt={sponsor.name} className="h-10 w-auto" />
                                            ) : (
                                                <span className="text-sm font-medium text-surface-700">{sponsor.name}</span>
                                            )}
                                            <span className="badge-purple text-[10px]">{sponsor.sponsorType}</span>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Tab: FAQs */}
                {activeTab === 5 && (
                    <div className="animate-fade-in space-y-3">
                        {event.faqs && event.faqs.length > 0 ? (
                            event.faqs.map((faq) => (
                                <details key={faq.id} className="card group">
                                    <summary className="px-5 py-4 cursor-pointer font-medium text-surface-900 list-none flex items-center justify-between">
                                        {faq.question}
                                        <svg className="w-5 h-5 text-surface-700/40 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </summary>
                                    <div className="px-5 pb-4 text-surface-700 text-sm border-t border-surface-100 pt-3">
                                        {faq.answer}
                                    </div>
                                </details>
                            ))
                        ) : (
                            <p className="text-center text-surface-700/50 py-8">No FAQs added yet.</p>
                        )}
                    </div>
                )}

                {/* Tab: Contact */}
                {activeTab === 6 && (
                    <div className="animate-fade-in">
                        <div className="card p-6 max-w-md">
                            <h3 className="font-semibold text-surface-900 mb-4">Contact the Organizer</h3>
                            {event.contactEmail && (
                                <div className="flex items-center gap-2 mb-3">
                                    <svg className="w-5 h-5 text-surface-700/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                    <a href={`mailto:${event.contactEmail}`} className="text-brand-600 hover:underline">{event.contactEmail}</a>
                                </div>
                            )}
                            {event.contactPhone && (
                                <div className="flex items-center gap-2">
                                    <svg className="w-5 h-5 text-surface-700/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                    </svg>
                                    <span className="text-surface-700">{event.contactPhone}</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
