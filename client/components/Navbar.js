'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
    const { user, isAuthenticated, isOrganizer, logout } = useAuth();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    return (
        <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-surface-200 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center">
                            <span className="text-white font-bold text-sm">CA</span>
                        </div>
                        <span className="text-xl font-bold text-surface-900">
                            Campus<span className="text-brand-600">Arena</span>
                        </span>
                    </Link>

                    {/* Desktop Nav Links */}
                    <div className="hidden md:flex items-center gap-6">
                        <Link href="/events" className="text-surface-700 hover:text-brand-600 font-medium transition-colors">
                            Events
                        </Link>
                        {isAuthenticated && (
                            <Link href="/dashboard" className="text-surface-700 hover:text-brand-600 font-medium transition-colors">
                                Dashboard
                            </Link>
                        )}
                        {isOrganizer && (
                            <Link href="/organizer/create-event" className="text-surface-700 hover:text-brand-600 font-medium transition-colors">
                                Create Event
                            </Link>
                        )}
                    </div>

                    {/* Right side */}
                    <div className="flex items-center gap-4">
                        {isAuthenticated ? (
                            <>
                                <ThemeToggle />
                                <NotificationBell />

                                {/* Profile dropdown */}
                                <div className="relative">
                                    <button
                                        onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                                        className="flex items-center gap-2 p-1.5 rounded-full hover:bg-surface-100 transition-colors"
                                    >
                                        {user.profilePicture ? (
                                            <img
                                                src={user.profilePicture}
                                                alt={user.fullName}
                                                className="w-8 h-8 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">
                                                {user.fullName?.charAt(0).toUpperCase()}
                                            </div>
                                        )}
                                    </button>

                                    {profileMenuOpen && (
                                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-surface-200 py-2 z-50">
                                            <div className="px-4 py-2 border-b border-surface-100">
                                                <p className="text-sm font-semibold text-surface-900">{user.fullName}</p>
                                                <p className="text-xs text-surface-700/60">{user.email}</p>
                                            </div>
                                            <Link
                                                href="/dashboard"
                                                className="block px-4 py-2 text-sm text-surface-700 hover:bg-surface-50"
                                                onClick={() => setProfileMenuOpen(false)}
                                            >
                                                My Dashboard
                                            </Link>
                                            <Link
                                                href="/dashboard?tab=profile"
                                                className="block px-4 py-2 text-sm text-surface-700 hover:bg-surface-50"
                                                onClick={() => setProfileMenuOpen(false)}
                                            >
                                                Edit Profile
                                            </Link>
                                            <Link
                                                href={`/users/${user.id}/portfolio`}
                                                className="block px-4 py-2 text-sm text-surface-700 hover:bg-surface-50"
                                                onClick={() => setProfileMenuOpen(false)}
                                            >
                                                My Portfolio
                                            </Link>
                                            <button
                                                onClick={() => { logout(); setProfileMenuOpen(false); }}
                                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                            >
                                                Log Out
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link href="/login" className="btn-secondary text-sm py-2 px-4">
                                    Log In
                                </Link>
                                <Link href="/register" className="btn-primary text-sm py-2 px-4">
                                    Sign Up
                                </Link>
                            </div>
                        )}

                        {/* Mobile menu toggle */}
                        <button
                            className="md:hidden p-2 rounded-lg hover:bg-surface-100"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        >
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                {mobileMenuOpen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Mobile menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden py-4 border-t border-surface-100">
                        <Link href="/events" className="block py-2 text-surface-700 hover:text-brand-600 font-medium">
                            Events
                        </Link>
                        {isAuthenticated && (
                            <Link href="/dashboard" className="block py-2 text-surface-700 hover:text-brand-600 font-medium">
                                Dashboard
                            </Link>
                        )}
                        {isOrganizer && (
                            <Link href="/organizer/create-event" className="block py-2 text-surface-700 hover:text-brand-600 font-medium">
                                Create Event
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </nav>
    );
}
