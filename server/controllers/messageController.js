const prisma = require('../config/db');

// GET /api/v1/teams/:id/messages
const getMessages = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const { page, limit } = req.query;
        const { paginate, buildPaginationMeta } = require('../utils/helpers');
        const pagination = paginate(page, limit);

        // Verify user is a member of this team
        const membership = await prisma.teamMember.findFirst({
            where: { teamId, userId: req.user.id },
        });

        if (!membership) {
            return res.status(403).json({ error: 'You are not a member of this team.' });
        }

        const [messages, total] = await Promise.all([
            prisma.message.findMany({
                where: { teamId },
                orderBy: { createdAt: 'desc' },
                skip: pagination.skip,
                take: pagination.take,
                include: {
                    sender: {
                        select: {
                            id: true,
                            fullName: true,
                            profilePicture: true,
                        },
                    },
                },
            }),
            prisma.message.count({ where: { teamId } }),
        ]);

        // Reverse to show oldest first in the current page
        messages.reverse();

        res.json({
            messages,
            pagination: buildPaginationMeta(total, pagination.page, pagination.limit),
        });
    } catch (err) {
        console.error('Get messages error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/teams/:id/messages
const sendMessage = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const { content } = req.body;

        // Verify user is a member
        const membership = await prisma.teamMember.findFirst({
            where: { teamId, userId: req.user.id },
        });

        if (!membership) {
            return res.status(403).json({ error: 'You are not a member of this team.' });
        }

        const message = await prisma.message.create({
            data: {
                teamId,
                senderId: req.user.id,
                content,
                messageType: 'text',
            },
            include: {
                sender: {
                    select: { id: true, fullName: true, profilePicture: true },
                },
            },
        });

        // Broadcast via Socket.IO
        const io = req.app.get('io');
        if (io) {
            io.to(`team:${teamId}:chat`).emit('newMessage', {
                messageId: message.id,
                senderId: message.senderId,
                senderName: message.sender.fullName,
                senderAvatar: message.sender.profilePicture,
                content: message.content,
                timestamp: message.createdAt,
                messageType: message.messageType,
            });
        }

        // Create notifications for other team members
        const otherMembers = await prisma.teamMember.findMany({
            where: { teamId, userId: { not: req.user.id } },
            select: { userId: true },
        });

        if (otherMembers.length > 0) {
            await prisma.notification.createMany({
                data: otherMembers.map((m) => ({
                    userId: m.userId,
                    title: 'New Message',
                    message: `${req.user.fullName}: ${content.substring(0, 100)}`,
                    type: 'new_message',
                    referenceId: teamId,
                    referenceType: 'team',
                })),
            });
        }

        res.status(201).json({ message: message });
    } catch (err) {
        console.error('Send message error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = { getMessages, sendMessage };
