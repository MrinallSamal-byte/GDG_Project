const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

function initializeSocket(io) {
    // Authenticate socket connections using JWT
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (!token) {
                return next(new Error('Authentication required'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await prisma.user.findUnique({
                where: { id: decoded.userId },
                select: { id: true, fullName: true, profilePicture: true },
            });

            if (!user) {
                return next(new Error('User not found'));
            }

            socket.user = user;
            next();
        } catch (err) {
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        const userId = socket.user.id;

        // Join the user's personal notification room
        socket.join(`user:${userId}`);

        // ─── Join Event Room (for registration / team updates) ───
        socket.on('joinEventRoom', (eventId) => {
            socket.join(`event:${eventId}:registrations`);
            socket.join(`event:${eventId}:teams`);
        });

        socket.on('leaveEventRoom', (eventId) => {
            socket.leave(`event:${eventId}:registrations`);
            socket.leave(`event:${eventId}:teams`);
        });

        // ─── Join Team Chat Room ───
        socket.on('joinTeamChat', async (teamId) => {
            // Verify the user is actually a member of this team
            const membership = await prisma.teamMember.findFirst({
                where: { teamId: parseInt(teamId), userId },
            });

            if (membership) {
                socket.join(`team:${teamId}:chat`);
                socket.join(`team:${teamId}:requests`);
            }
        });

        socket.on('leaveTeamChat', (teamId) => {
            socket.leave(`team:${teamId}:chat`);
            socket.leave(`team:${teamId}:requests`);
        });

        // ─── Team Chat: Send Message ───
        socket.on('sendMessage', async (data) => {
            try {
                const { teamId, content } = data;
                const teamIdNum = parseInt(teamId);

                const membership = await prisma.teamMember.findFirst({
                    where: { teamId: teamIdNum, userId },
                });

                if (!membership) return;

                const message = await prisma.message.create({
                    data: {
                        teamId: teamIdNum,
                        senderId: userId,
                        content,
                        messageType: 'text',
                    },
                });

                io.to(`team:${teamId}:chat`).emit('newMessage', {
                    messageId: message.id,
                    senderId: userId,
                    senderName: socket.user.fullName,
                    senderAvatar: socket.user.profilePicture,
                    content: message.content,
                    timestamp: message.createdAt,
                    messageType: 'text',
                });
            } catch (err) {
                console.error('Socket sendMessage error:', err);
            }
        });

        // ─── Typing Indicator ───
        socket.on('typing', (data) => {
            socket.to(`team:${data.teamId}:chat`).emit('userTyping', {
                userId,
                userName: socket.user.fullName,
                isTyping: data.isTyping,
            });
        });

        // ─── Read Receipts ───
        socket.on('markRead', (data) => {
            socket.to(`team:${data.teamId}:chat`).emit('messageRead', {
                userId,
                lastReadMessageId: data.messageId,
            });
        });

        // ─── Disconnect ───
        socket.on('disconnect', () => {
            // Nothing special needed — Socket.IO handles room cleanup
        });
    });
}

module.exports = { initializeSocket };
