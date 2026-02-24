const prisma = require('../config/db');

// GET /api/v1/notifications
const getNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page, limit } = req.query;
        const { paginate, buildPaginationMeta } = require('../utils/helpers');
        const pagination = paginate(page, limit);

        const [notifications, total, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                skip: pagination.skip,
                take: pagination.take,
            }),
            prisma.notification.count({ where: { userId } }),
            prisma.notification.count({ where: { userId, isRead: false } }),
        ]);

        res.json({
            notifications,
            unreadCount,
            pagination: buildPaginationMeta(total, pagination.page, pagination.limit),
        });
    } catch (err) {
        console.error('Get notifications error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/notifications/:id/read
const markAsRead = async (req, res) => {
    try {
        const notifId = parseInt(req.params.id);

        const notification = await prisma.notification.findUnique({ where: { id: notifId } });
        if (!notification || notification.userId !== req.user.id) {
            return res.status(404).json({ error: 'Notification not found.' });
        }

        await prisma.notification.update({
            where: { id: notifId },
            data: { isRead: true },
        });

        res.json({ message: 'Notification marked as read.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/notifications/read-all
const markAllAsRead = async (req, res) => {
    try {
        await prisma.notification.updateMany({
            where: { userId: req.user.id, isRead: false },
            data: { isRead: true },
        });

        res.json({ message: 'All notifications marked as read.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = { getNotifications, markAsRead, markAllAsRead };
