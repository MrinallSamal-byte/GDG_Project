import Link from 'next/link';
import { format } from 'date-fns';

const categoryColors = {
    hackathon: 'bg-purple-100 text-purple-700',
    workshop: 'bg-blue-100 text-blue-700',
    quiz: 'bg-yellow-100 text-yellow-700',
    coding_contest: 'bg-green-100 text-green-700',
    design: 'bg-pink-100 text-pink-700',
    ideathon: 'bg-indigo-100 text-indigo-700',
    paper_presentation: 'bg-orange-100 text-orange-700',
    case_study: 'bg-teal-100 text-teal-700',
    cultural: 'bg-rose-100 text-rose-700',
    sports: 'bg-emerald-100 text-emerald-700',
    other: 'bg-gray-100 text-gray-700',
};

const modeLabels = {
    online: '🌐 Online',
    offline: '📍 Offline',
    hybrid: '🔄 Hybrid',
};

export default function EventCard({ event }) {
    const regCount = event._count?.registrations || 0;
    const maxParticipants = event.maxParticipants;
    const spotsText = maxParticipants ? `${regCount}/${maxParticipants}` : `${regCount} registered`;
    const progressPercent = maxParticipants ? Math.min(100, (regCount / maxParticipants) * 100) : 0;

    const eventDate = event.eventStart
        ? format(new Date(event.eventStart), 'MMM d, yyyy')
        : 'TBD';

    const isRegistrationOpen = event.status === 'published';

    return (
        <Link href={`/events/${event.id}`} className="card group overflow-hidden block">
            {/* Banner */}
            <div className="relative h-44 bg-gradient-to-br from-brand-400 to-accent-400 overflow-hidden">
                {event.bannerImage ? (
                    <img
                        src={event.bannerImage}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <span className="text-5xl font-black text-white/20">{event.title?.charAt(0)}</span>
                    </div>
                )}

                {/* Category tag */}
                <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold ${categoryColors[event.category] || categoryColors.other}`}>
                    {event.category?.replace('_', ' ')}
                </span>

                {/* Mode badge */}
                <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-white/90 text-xs font-medium text-surface-700 backdrop-blur-sm">
                    {modeLabels[event.mode] || event.mode}
                </span>
            </div>

            {/* Content */}
            <div className="p-4">
                <h3 className="font-bold text-surface-900 text-lg mb-1 line-clamp-1 group-hover:text-brand-600 transition-colors">
                    {event.title}
                </h3>

                <div className="flex items-center gap-3 text-sm text-surface-700/70 mb-3">
                    <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        {eventDate}
                    </span>
                    <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {spotsText}
                    </span>
                </div>

                {/* Registration progress bar */}
                {maxParticipants && (
                    <div className="w-full h-1.5 bg-surface-100 rounded-full mb-3 overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-brand-500 to-accent-500 rounded-full transition-all duration-500"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                )}

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        {event.prizePoolTotal > 0 && (
                            <span className="badge-green">₹{Number(event.prizePoolTotal).toLocaleString()}</span>
                        )}
                        {event.hasParticipationCert && (
                            <span className="badge-blue">Certificate</span>
                        )}
                        {event.registrationFee == 0 && (
                            <span className="badge-purple">Free</span>
                        )}
                    </div>

                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${isRegistrationOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                        {isRegistrationOpen ? 'Open' : 'Closed'}
                    </span>
                </div>
            </div>
        </Link>
    );
}
