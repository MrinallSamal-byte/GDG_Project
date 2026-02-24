import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export const metadata = {
    title: 'CampusArena — College Events & Hackathon Platform',
    description: 'Discover events, form teams, and compete. Your campus, your arena.',
    keywords: 'college events, hackathons, workshops, campus, teams, competitions',
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className="min-h-screen flex flex-col">
                <AuthProvider>
                    <SocketProvider>
                        <Navbar />
                        <main className="flex-1">{children}</main>
                        <Footer />
                    </SocketProvider>
                </AuthProvider>
            </body>
        </html>
    );
}
