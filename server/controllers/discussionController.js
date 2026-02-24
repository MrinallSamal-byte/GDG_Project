const prisma = require('../config/db');

// E13: Discussion Forum

// POST /api/v1/events/:eventId/discussions
exports.createThread = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { title, content } = req.body;

        // Verify event exists
        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) return res.status(404).json({ error: 'Event not found.' });

        const thread = await prisma.discussionThread.create({
            data: {
                eventId,
                authorId: req.user.id,
                title,
                content,
            },
            include: {
                author: { select: { id: true, fullName: true, profilePicture: true } },
                _count: { select: { replies: true } },
            },
        });

        res.status(201).json({ thread });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/discussions
exports.getThreads = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        const [threads, total] = await Promise.all([
            prisma.discussionThread.findMany({
                where: { eventId },
                include: {
                    author: { select: { id: true, fullName: true, profilePicture: true } },
                    _count: { select: { replies: true } },
                },
                orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.discussionThread.count({ where: { eventId } }),
        ]);

        res.json({ threads, total, page, totalPages: Math.ceil(total / limit) });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/discussions/:threadId
exports.getThread = async (req, res, next) => {
    try {
        const thread = await prisma.discussionThread.findUnique({
            where: { id: parseInt(req.params.threadId) },
            include: {
                author: { select: { id: true, fullName: true, profilePicture: true, collegeName: true } },
                replies: {
                    include: {
                        author: { select: { id: true, fullName: true, profilePicture: true } },
                    },
                    orderBy: { createdAt: 'asc' },
                },
            },
        });

        if (!thread) return res.status(404).json({ error: 'Thread not found.' });
        res.json({ thread });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/discussions/:threadId/replies
exports.createReply = async (req, res, next) => {
    try {
        const threadId = parseInt(req.params.threadId);
        const { content } = req.body;

        const thread = await prisma.discussionThread.findUnique({ where: { id: threadId } });
        if (!thread) return res.status(404).json({ error: 'Thread not found.' });

        const reply = await prisma.discussionReply.create({
            data: {
                threadId,
                authorId: req.user.id,
                content,
            },
            include: {
                author: { select: { id: true, fullName: true, profilePicture: true } },
            },
        });

        // Notify thread author (if not self-replying)
        if (thread.authorId !== req.user.id) {
            await prisma.notification.create({
                data: {
                    userId: thread.authorId,
                    title: 'New Reply',
                    message: `${req.user.fullName || 'Someone'} replied to your thread "${thread.title}".`,
                    type: 'announcement',
                    referenceId: threadId,
                    referenceType: 'discussion',
                },
            });
        }

        res.status(201).json({ reply });
    } catch (err) {
        next(err);
    }
};

// PUT /api/v1/discussions/:threadId/pin  (organizer)
exports.togglePin = async (req, res, next) => {
    try {
        const threadId = parseInt(req.params.threadId);
        const thread = await prisma.discussionThread.findUnique({
            where: { id: threadId },
            include: { event: true },
        });

        if (!thread) return res.status(404).json({ error: 'Thread not found.' });
        if (thread.event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the organizer can pin threads.' });
        }

        const updated = await prisma.discussionThread.update({
            where: { id: threadId },
            data: { isPinned: !thread.isPinned },
        });

        res.json({ thread: updated });
    } catch (err) {
        next(err);
    }
};

// DELETE /api/v1/discussions/:threadId
exports.deleteThread = async (req, res, next) => {
    try {
        const threadId = parseInt(req.params.threadId);
        const thread = await prisma.discussionThread.findUnique({
            where: { id: threadId },
            include: { event: true },
        });

        if (!thread) return res.status(404).json({ error: 'Thread not found.' });
        if (thread.authorId !== req.user.id && thread.event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        await prisma.discussionThread.delete({ where: { id: threadId } });
        res.json({ message: 'Thread deleted.' });
    } catch (err) {
        next(err);
    }
};
