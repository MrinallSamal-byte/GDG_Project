'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import EventCard from '../components/EventCard';
import { eventApi } from '../lib/api';

const categories = [
    { key: 'all', label: 'All Events' },
    { key: 'hackathon', label: 'Hackathons' },
    { key: 'workshop', label: 'Workshops' },
    { key: 'quiz', label: 'Quizzes' },
    { key: 'coding_contest', label: 'Coding Contests' },
    { key: 'design', label: 'Design' },
    { key: 'ideathon', label: 'Ideathons' },
    { key: 'cultural', label: 'Cultural' },
    { key: 'sports', label: 'Sports' },
];

export default function HomePage() {
    const [featuredEvents, setFeaturedEvents] = useState([]);
    const [events, setEvents] = useState([]);
    const [activeCategory, setActiveCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('newest');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const [featuredRes, eventsRes] = await Promise.all([
                    eventApi.featured(),
                    eventApi.list({ page: 1, limit: 12 }),
                ]);
                setFeaturedEvents(featuredRes.data.events);
                setEvents(eventsRes.data.events);
            } catch (err) {
                console.error('Failed to load events:', err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    useEffect(() => {
        const fetchFiltered = async () => {
            try {
                const params = { page: 1, limit: 12, sort: sortBy };
                if (activeCategory !== 'all') params.category = activeCategory;
                if (searchQuery) params.search = searchQuery;

                const res = await eventApi.list(params);
                setEvents(res.data.events);
            } catch (err) {
                console.error('Filter error:', err);
            }
        };

        const debounce = setTimeout(fetchFiltered, 300);
        return () => clearTimeout(debounce);
    }, [activeCategory, searchQuery, sortBy]);

    return (
        <div className="page-enter">
            {/* ─── Hero Section ─── */}
            <section className="relative overflow-hidden bg-gradient-to-br from-surface-900 via-brand-900 to-surface-900 text-white">
                {/* Decorative elements */}
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute top-20 left-10 w-72 h-72 bg-brand-500/20 rounded-full blur-3xl" />
                    <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-600/5 rounded-full blur-3xl" />
                </div>

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
                    <div className="text-center">
                        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
                            Discover. Compete. Build.
                            <br />
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-brand-400 via-accent-400 to-brand-400">
                                Your Campus, Your Arena.
                            </span>
                        </h1>
                        <p className="text-lg md:text-xl text-surface-200/80 max-w-2xl mx-auto mb-10">
                            Find hackathons, workshops, and competitions. Form teams with the right skills. Build products that matter.
                        </p>

                        {/* Search Bar */}
                        <div className="max-w-xl mx-auto mb-10">
                            <div className="relative">
                                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-200/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search events, hackathons, workshops..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white placeholder:text-surface-200/40 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:bg-white/15 transition-all"
                                />
                            </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="flex flex-wrap items-center justify-center gap-8 text-sm">
                            <div className="flex items-center gap-2">
                                <span className="text-2xl font-bold text-brand-400">50+</span>
                                <span className="text-surface-200/70">Events</span>
                            </div>
                            <div className="w-px h-8 bg-white/20" />
                            <div className="flex items-center gap-2">
                                <span className="text-2xl font-bold text-accent-400">2000+</span>
                                <span className="text-surface-200/70">Participants</span>
                            </div>
                            <div className="w-px h-8 bg-white/20" />
                            <div className="flex items-center gap-2">
                                <span className="text-2xl font-bold text-green-400">100+</span>
                                <span className="text-surface-200/70">Teams Formed</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── Featured Events Carousel ─── */}
            {featuredEvents.length > 0 && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                    <h2 className="section-title mb-6">🔥 Featured Events</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {featuredEvents.map((event) => (
                            <EventCard key={event.id} event={event} />
                        ))}
                    </div>
                </section>
            )}

            {/* ─── Category Filters ─── */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="flex flex-wrap items-center gap-3 mb-6">
                    {categories.map((cat) => (
                        <button
                            key={cat.key}
                            onClick={() => setActiveCategory(cat.key)}
                            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${activeCategory === cat.key
                                    ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25'
                                    : 'bg-surface-100 text-surface-700 hover:bg-surface-200'
                                }`}
                        >
                            {cat.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center justify-between mb-6">
                    <p className="text-sm text-surface-700/70">
                        {events.length} events found
                    </p>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="text-sm border border-surface-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                        <option value="newest">Newest First</option>
                        <option value="deadline">Deadline Soon</option>
                        <option value="popular">Most Popular</option>
                    </select>
                </div>
            </section>

            {/* ─── Event Cards Grid ─── */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="card overflow-hidden">
                                <div className="skeleton h-44" />
                                <div className="p-4 space-y-3">
                                    <div className="skeleton h-5 w-3/4" />
                                    <div className="skeleton h-4 w-1/2" />
                                    <div className="skeleton h-3 w-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : events.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {events.map((event) => (
                            <EventCard key={event.id} event={event} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16">
                        <div className="text-6xl mb-4">🎯</div>
                        <h3 className="text-xl font-semibold text-surface-900 mb-2">No events found</h3>
                        <p className="text-surface-700/60">Try adjusting your filters or check back later.</p>
                    </div>
                )}
            </section>
        </div>
    );
}
