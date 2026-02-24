const prisma = require('../config/db');

// E4: Submission System

// POST /api/v1/events/:eventId/submissions
exports.createSubmission = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const userId = req.user.id;
        const { title, description, linkUrl, demoUrl, repoUrl, teamId } = req.body;

        // Verify user is registered for this event
        const registration = await prisma.registration.findFirst({
            where: { eventId, userId, status: 'confirmed' },
        });
        if (!registration) {
            return res.status(403).json({ error: 'You must be registered for this event to submit.' });
        }

        // Check submission deadline
        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (event.submissionDeadline && new Date() > new Date(event.submissionDeadline)) {
            return res.status(400).json({ error: 'Submission deadline has passed.' });
        }

        // Check for duplicate submission
        const existing = await prisma.submission.findFirst({
            where: { eventId, userId },
        });
        if (existing) {
            return res.status(400).json({ error: 'You have already submitted. Use update endpoint instead.' });
        }

        // Handle file upload
        let fileUrl = null;
        if (req.file) {
            fileUrl = `/uploads/${req.file.filename}`;
        }

        const submission = await prisma.submission.create({
            data: {
                eventId,
                userId,
                teamId: teamId ? parseInt(teamId) : null,
                title,
                description,
                fileUrl,
                linkUrl,
                demoUrl,
                repoUrl,
            },
        });

        // Notify organizer
        await prisma.notification.create({
            data: {
                userId: event.organizerId,
                title: 'New Submission',
                message: `${req.user.fullName || 'A participant'} submitted "${title}" for "${event.title}".`,
                type: 'submission',
                referenceId: submission.id,
                referenceType: 'submission',
            },
        });

        res.status(201).json({ submission });
    } catch (err) {
        next(err);
    }
};

// PUT /api/v1/submissions/:id
exports.updateSubmission = async (req, res, next) => {
    try {
        const subId = parseInt(req.params.id);
        const sub = await prisma.submission.findUnique({ where: { id: subId } });

        if (!sub) return res.status(404).json({ error: 'Submission not found.' });
        if (sub.userId !== req.user.id) return res.status(403).json({ error: 'Not your submission.' });
        if (sub.status !== 'submitted') {
            return res.status(400).json({ error: 'Cannot update a submission that is already under review.' });
        }

        // Check deadline
        const event = await prisma.event.findUnique({ where: { id: sub.eventId } });
        if (event.submissionDeadline && new Date() > new Date(event.submissionDeadline)) {
            return res.status(400).json({ error: 'Submission deadline has passed.' });
        }

        const { title, description, linkUrl, demoUrl, repoUrl } = req.body;
        let fileUrl = sub.fileUrl;
        if (req.file) {
            fileUrl = `/uploads/${req.file.filename}`;
        }

        const updated = await prisma.submission.update({
            where: { id: subId },
            data: { title, description, linkUrl, demoUrl, repoUrl, fileUrl },
        });

        res.json({ submission: updated });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/submissions
exports.getEventSubmissions = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        const [submissions, total] = await Promise.all([
            prisma.submission.findMany({
                where: { eventId },
                include: {
                    user: { select: { id: true, fullName: true, collegeName: true, profilePicture: true } },
                    team: { select: { id: true, teamName: true } },
                    _count: { select: { scores: true } },
                },
                orderBy: { submittedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.submission.count({ where: { eventId } }),
        ]);

        res.json({ submissions, total, page, totalPages: Math.ceil(total / limit) });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/submissions/:id
exports.getSubmissionById = async (req, res, next) => {
    try {
        const submission = await prisma.submission.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                user: { select: { id: true, fullName: true, collegeName: true } },
                team: { select: { id: true, teamName: true, members: { include: { user: { select: { fullName: true } } } } } },
                scores: {
                    include: {
                        criteria: true,
                        judge: { select: { fullName: true } },
                    },
                },
            },
        });

        if (!submission) return res.status(404).json({ error: 'Submission not found.' });
        res.json({ submission });
    } catch (err) {
        next(err);
    }
};
