require('dotenv').config({ path: '../.env' });

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { Server } = require('socket.io');
const { apiLimiter } = require('./middleware/rateLimiter');
const { initializeSocket } = require('./socket/socketHandler');

// ─── Core Route imports ───
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const eventRoutes = require('./routes/eventRoutes');
const formFieldRoutes = require('./routes/formFieldRoutes');
const { eventRegistrationRoutes, registrationRoutes } = require('./routes/registrationRoutes');
const { eventTeamRoutes, teamRoutes, joinRequestRoutes } = require('./routes/teamRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// ─── Future Enhancement Route imports ───
const paymentRoutes = require('./routes/paymentRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');
const { eventSubmissionRoutes, submissionRoutes } = require('./routes/submissionRoutes');
const { eventJudgingRoutes, judgingRoutes } = require('./routes/judgingRoutes');
const oauthRoutes = require('./routes/oauthRoutes');
const checkinRoutes = require('./routes/checkinRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const { eventDiscussionRoutes, discussionRoutes } = require('./routes/discussionRoutes');
const portfolioRoutes = require('./routes/portfolioRoutes');
const recommendationRoutes = require('./routes/recommendationRoutes');
const templateRoutes = require('./routes/templateRoutes');

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true,
    },
});

// Store io instance on app so controllers can access it
app.set('io', io);

// Initialize socket event handlers
initializeSocket(io);

// ─── Global Middleware ───
app.use(helmet());
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(apiLimiter);

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Core API Routes ───
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/events', formFieldRoutes);
app.use('/api/v1/events', eventRegistrationRoutes);
app.use('/api/v1/events', eventTeamRoutes);
app.use('/api/v1/registrations', registrationRoutes);
app.use('/api/v1/teams', teamRoutes);
app.use('/api/v1/join-requests', joinRequestRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// ─── Future Enhancement Routes ───
app.use('/api/v1/payments', paymentRoutes);              // E1: Payments
app.use('/api/v1/certificates', certificateRoutes);       // E2: Certificates
app.use('/api/v1/events', leaderboardRoutes);             // E3: Leaderboard
app.use('/api/v1/events', eventSubmissionRoutes);         // E4: Submissions (event-scoped)
app.use('/api/v1/submissions', submissionRoutes);         // E4: Submissions (standalone)
app.use('/api/v1/events', eventJudgingRoutes);            // E5: Judging (event-scoped)
app.use('/api/v1', judgingRoutes);                        // E5: Judging (standalone)
app.use('/api/v1/auth', oauthRoutes);                    // E6: OAuth
app.use('/api/v1/events', checkinRoutes);                 // E11 + E17: QR Check-in & Attendance
app.use('/api/v1/events', calendarRoutes);                // E12: Calendar
app.use('/api/v1/events', eventDiscussionRoutes);         // E13: Discussions (event-scoped)
app.use('/api/v1/discussions', discussionRoutes);          // E13: Discussions (standalone)
app.use('/api/v1/users', portfolioRoutes);                // E14: Portfolio
app.use('/api/v1/events', recommendationRoutes);          // E15: AI Team Recommendations
app.use('/api/v1/event-templates', templateRoutes);       // E16: Event Templates

// Health check
app.get('/api/v1/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found.' });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);

    if (err.name === 'MulterError') {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File size exceeds the allowed limit.' });
        }
        return res.status(400).json({ error: err.message });
    }

    res.status(500).json({
        error: process.env.NODE_ENV === 'production'
            ? 'Internal server error.'
            : err.message,
    });
});

// ─── Start Server ───
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`CampusArena server running on port ${PORT}`);
    console.log(`WebSocket server ready`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, server, io };
