import Link from 'next/link';

export default function Footer() {
    return (
        <footer className="bg-surface-900 text-surface-200 mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="col-span-1 md:col-span-1">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-400 to-accent-400 flex items-center justify-center">
                                <span className="text-white font-bold text-sm">CA</span>
                            </div>
                            <span className="text-lg font-bold text-white">CampusArena</span>
                        </div>
                        <p className="text-sm text-surface-200/70 leading-relaxed">
                            Your campus, your arena. Discover events, build teams, and compete with the best.
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h4 className="text-white font-semibold mb-3">Quick Links</h4>
                        <ul className="space-y-2 text-sm">
                            <li><Link href="/events" className="hover:text-brand-400 transition-colors">Browse Events</Link></li>
                            <li><Link href="/events?category=hackathon" className="hover:text-brand-400 transition-colors">Hackathons</Link></li>
                            <li><Link href="/events?category=workshop" className="hover:text-brand-400 transition-colors">Workshops</Link></li>
                            <li><Link href="/events?category=quiz" className="hover:text-brand-400 transition-colors">Quizzes</Link></li>
                        </ul>
                    </div>

                    {/* Support */}
                    <div>
                        <h4 className="text-white font-semibold mb-3">Support</h4>
                        <ul className="space-y-2 text-sm">
                            <li><Link href="#" className="hover:text-brand-400 transition-colors">Help Center</Link></li>
                            <li><Link href="#" className="hover:text-brand-400 transition-colors">Contact Us</Link></li>
                            <li><Link href="#" className="hover:text-brand-400 transition-colors">Privacy Policy</Link></li>
                            <li><Link href="#" className="hover:text-brand-400 transition-colors">Terms of Service</Link></li>
                        </ul>
                    </div>

                    {/* Social */}
                    <div>
                        <h4 className="text-white font-semibold mb-3">Connect</h4>
                        <div className="flex gap-3">
                            <a href="#" className="w-9 h-9 rounded-lg bg-surface-800 hover:bg-brand-600 flex items-center justify-center transition-colors">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 4.557a9.83 9.83 0 01-2.828.775 4.932 4.932 0 002.165-2.724 9.864 9.864 0 01-3.127 1.195 4.916 4.916 0 00-8.384 4.482A13.944 13.944 0 011.671 3.149a4.916 4.916 0 001.523 6.574 4.897 4.897 0 01-2.229-.616v.062a4.918 4.918 0 003.946 4.827 4.902 4.902 0 01-2.224.084 4.92 4.92 0 004.6 3.417A9.867 9.867 0 010 19.54a13.94 13.94 0 007.548 2.212c9.057 0 14.01-7.503 14.01-14.01 0-.213-.005-.425-.014-.636A10.012 10.012 0 0024 4.557z" /></svg>
                            </a>
                            <a href="#" className="w-9 h-9 rounded-lg bg-surface-800 hover:bg-brand-600 flex items-center justify-center transition-colors">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" /></svg>
                            </a>
                            <a href="#" className="w-9 h-9 rounded-lg bg-surface-800 hover:bg-brand-600 flex items-center justify-center transition-colors">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
                            </a>
                        </div>
                    </div>
                </div>

                <div className="border-t border-surface-800 mt-10 pt-6 text-center text-sm text-surface-200/50">
                    <p>&copy; {new Date().getFullYear()} CampusArena. Built for college students, by college students.</p>
                </div>
            </div>
        </footer>
    );
}
