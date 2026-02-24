import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import { ThemeProvider } from '../context/ThemeContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export const metadata = {
    title: 'CampusArena — College Events & Hackathon Platform',
    description: 'Discover events, form teams, and compete. Your campus, your arena.',
    keywords: 'college events, hackathons, workshops, campus, teams, competitions',
    manifest: '/manifest.json',
    themeColor: '#6366f1',
    viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <link rel="manifest" href="/manifest.json" />
                <meta name="theme-color" content="#6366f1" />
                <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
            </head>
            <body className="min-h-screen flex flex-col bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300">
                <ThemeProvider>
                    <AuthProvider>
                        <SocketProvider>
                            <Navbar />
                            <main className="flex-1">{children}</main>
                            <Footer />
                        </SocketProvider>
                    </AuthProvider>
                </ThemeProvider>
                {/* PWA Service Worker Registration */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            if ('serviceWorker' in navigator) {
                                window.addEventListener('load', () => {
                                    navigator.serviceWorker.register('/sw.js')
                                        .then(reg => console.log('SW registered:', reg.scope))
                                        .catch(err => console.log('SW registration failed:', err));
                                });
                            }
                        `,
                    }}
                />
            </body>
        </html>
    );
}
