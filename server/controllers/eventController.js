const prisma = require('../config/db');
const { paginate, buildPaginationMeta, sanitizeHtml } = require('../utils/helpers');

// GET /api/v1/events
const listEvents = async (req, res) => {
    try {
        const { category, status, mode, search, fee, sort, page, limit } = req.query;
        const pagination = paginate(page, limit);

        const where = { status: 'published' };

        if (category && category !== 'all') where.category = category;
        if (status) where.status = status;
        if (mode) where.mode = mode;
        if (fee === 'free') where.registrationFee = 0;
        if (fee === 'paid') where.registrationFee = { gt: 0 };
        if (search) {
            where.OR = [
                { title: { contains: search } },
                { description: { contains: search } },
            ];
        }

        let orderBy = { createdAt: 'desc' };
        if (sort === 'deadline') orderBy = { registrationEnd: 'asc' };
        if (sort === 'popular') orderBy = { registrations: { _count: 'desc' } };

        const [events, total] = await Promise.all([
            prisma.event.findMany({
                where,
                orderBy,
                skip: pagination.skip,
                take: pagination.take,
                select: {
                    id: true,
                    title: true,
                    category: true,
                    bannerImage: true,
                    mode: true,
                    registrationEnd: true,
                    eventStart: true,
                    participationType: true,
                    prizePoolTotal: true,
                    hasParticipationCert: true,
                    maxParticipants: true,
                    registrationFee: true,
                    status: true,
                    isFeatured: true,
                    createdAt: true,
                    _count: { select: { registrations: true } },
                },
            }),
            prisma.event.count({ where }),
        ]);

        res.json({
            events,
            pagination: buildPaginationMeta(total, pagination.page, pagination.limit),
        });
    } catch (err) {
        console.error('List events error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/events/featured
const getFeaturedEvents = async (req, res) => {
    try {
        const events = await prisma.event.findMany({
            where: { isFeatured: true, status: 'published' },
            take: 6,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                title: true,
                category: true,
                bannerImage: true,
                mode: true,
                eventStart: true,
                prizePoolTotal: true,
                hasParticipationCert: true,
                _count: { select: { registrations: true } },
            },
        });

        res.json({ events });
    } catch (err) {
        console.error('Get featured events error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/events/:id
const getEventById = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: {
                organizer: {
                    select: { id: true, fullName: true, email: true, profilePicture: true },
                },
                prizes: { orderBy: { id: 'asc' } },
                rounds: { orderBy: { roundNumber: 'asc' } },
                faqs: { orderBy: { displayOrder: 'asc' } },
                judges: true,
                sponsors: true,
                customFields: { orderBy: { displayOrder: 'asc' } },
                _count: { select: { registrations: true, teams: true } },
            },
        });

        if (!event) {
            return res.status(404).json({ error: 'Event not found.' });
        }

        res.json({ event });
    } catch (err) {
        console.error('Get event error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/events
const createEvent = async (req, res) => {
    try {
        const data = { ...req.body, organizerId: req.user.id };

        // Sanitize rich text fields
        if (data.description) data.description = sanitizeHtml(data.description);
        if (data.rules) data.rules = sanitizeHtml(data.rules);

        // Convert date strings to Date objects
        const dateFields = ['registrationStart', 'registrationEnd', 'eventStart', 'eventEnd', 'submissionDeadline'];
        dateFields.forEach((field) => {
            if (data[field]) data[field] = new Date(data[field]);
        });

        const event = await prisma.event.create({
            data,
            select: {
                id: true,
                title: true,
                category: true,
                status: true,
                createdAt: true,
            },
        });

        res.status(201).json({ message: 'Event created.', event });
    } catch (err) {
        console.error('Create event error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/events/:id
const updateEvent = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);

        const existingEvent = await prisma.event.findUnique({ where: { id: eventId } });
        if (!existingEvent) {
            return res.status(404).json({ error: 'Event not found.' });
        }

        if (existingEvent.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'You can only edit your own events.' });
        }

        const data = { ...req.body };
        if (data.description) data.description = sanitizeHtml(data.description);
        if (data.rules) data.rules = sanitizeHtml(data.rules);

        const dateFields = ['registrationStart', 'registrationEnd', 'eventStart', 'eventEnd', 'submissionDeadline'];
        dateFields.forEach((field) => {
            if (data[field]) data[field] = new Date(data[field]);
        });

        const event = await prisma.event.update({
            where: { id: eventId },
            data,
        });

        res.json({ message: 'Event updated.', event });
    } catch (err) {
        console.error('Update event error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// DELETE /api/v1/events/:id
const deleteEvent = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) {
            return res.status(404).json({ error: 'Event not found.' });
        }

        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'You can only delete your own events.' });
        }

        // Soft-delete by changing status to cancelled
        await prisma.event.update({
            where: { id: eventId },
            data: { status: 'cancelled' },
        });

        res.json({ message: 'Event archived.' });
    } catch (err) {
        console.error('Delete event error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/events/:id/stats
const getEventStats = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);

        const [totalRegistrations, teamCount, soloCount, techStackDistribution] = await Promise.all([
            prisma.registration.count({ where: { eventId, status: 'confirmed' } }),
            prisma.team.count({ where: { eventId } }),
            prisma.registration.count({
                where: { eventId, registrationType: 'individual', status: 'confirmed' },
            }),
            prisma.registrationTechStack.groupBy({
                by: ['techName'],
                where: {
                    registration: { eventId },
                },
                _count: { techName: true },
                orderBy: { _count: { techName: 'desc' } },
                take: 15,
            }),
        ]);

        res.json({
            stats: {
                totalRegistrations,
                teamCount,
                soloCount,
                techStackDistribution: techStackDistribution.map((ts) => ({
                    name: ts.techName,
                    count: ts._count.techName,
                })),
            },
        });
    } catch (err) {
        console.error('Get event stats error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// --- Sub-resource endpoints ---

// Rounds
const getEventRounds = async (req, res) => {
    try {
        const rounds = await prisma.eventRound.findMany({
            where: { eventId: parseInt(req.params.id) },
            orderBy: { roundNumber: 'asc' },
        });
        res.json({ rounds });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const addEventRound = async (req, res) => {
    try {
        const round = await prisma.eventRound.create({
            data: {
                eventId: parseInt(req.params.id),
                ...req.body,
                startDate: req.body.startDate ? new Date(req.body.startDate) : null,
                endDate: req.body.endDate ? new Date(req.body.endDate) : null,
            },
        });
        res.status(201).json({ round });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// FAQs
const getEventFaqs = async (req, res) => {
    try {
        const faqs = await prisma.eventFaq.findMany({
            where: { eventId: parseInt(req.params.id) },
            orderBy: { displayOrder: 'asc' },
        });
        res.json({ faqs });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const addEventFaq = async (req, res) => {
    try {
        const faq = await prisma.eventFaq.create({
            data: { eventId: parseInt(req.params.id), ...req.body },
        });
        res.status(201).json({ faq });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// Judges
const getEventJudges = async (req, res) => {
    try {
        const judges = await prisma.eventJudge.findMany({
            where: { eventId: parseInt(req.params.id) },
        });
        res.json({ judges });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const addEventJudge = async (req, res) => {
    try {
        const judge = await prisma.eventJudge.create({
            data: { eventId: parseInt(req.params.id), ...req.body },
        });
        res.status(201).json({ judge });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// Sponsors
const getEventSponsors = async (req, res) => {
    try {
        const sponsors = await prisma.eventSponsor.findMany({
            where: { eventId: parseInt(req.params.id) },
        });
        res.json({ sponsors });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const addEventSponsor = async (req, res) => {
    try {
        const sponsor = await prisma.eventSponsor.create({
            data: { eventId: parseInt(req.params.id), ...req.body },
        });
        res.status(201).json({ sponsor });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// Prizes
const getEventPrizes = async (req, res) => {
    try {
        const prizes = await prisma.eventPrize.findMany({
            where: { eventId: parseInt(req.params.id) },
            orderBy: { id: 'asc' },
        });
        res.json({ prizes });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const addEventPrize = async (req, res) => {
    try {
        const prize = await prisma.eventPrize.create({
            data: { eventId: parseInt(req.params.id), ...req.body },
        });
        res.status(201).json({ prize });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// Announcements
const getAnnouncements = async (req, res) => {
    try {
        const announcements = await prisma.eventAnnouncement.findMany({
            where: { eventId: parseInt(req.params.id) },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ announcements });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const postAnnouncement = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);

        const announcement = await prisma.eventAnnouncement.create({
            data: { eventId, ...req.body },
        });

        // Create a notification for each registered participant
        const registrations = await prisma.registration.findMany({
            where: { eventId, status: 'confirmed' },
            select: { userId: true },
        });

        if (registrations.length > 0) {
            await prisma.notification.createMany({
                data: registrations.map((reg) => ({
                    userId: reg.userId,
                    title: `New announcement: ${req.body.title}`,
                    message: req.body.content.substring(0, 200),
                    type: 'announcement',
                    referenceId: eventId,
                    referenceType: 'event',
                })),
            });
        }

        // Emit real-time notification via Socket.IO
        const io = req.app.get('io');
        if (io) {
            registrations.forEach((reg) => {
                io.to(`user:${reg.userId}`).emit('notification', {
                    title: `New announcement: ${req.body.title}`,
                    type: 'announcement',
                });
            });
        }

        res.status(201).json({ announcement });
    } catch (err) {
        console.error('Post announcement error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// E10: Clone Event
const cloneEvent = async (req, res) => {
    try {
        const sourceId = parseInt(req.params.id);
        const source = await prisma.event.findUnique({
            where: { id: sourceId },
            include: { rounds: true, faqs: true, prizes: true, judges: true, sponsors: true, customFields: true },
        });

        if (!source) return res.status(404).json({ error: 'Event not found.' });
        if (source.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the organizer can clone this event.' });
        }

        const {
            id, createdAt, updatedAt, status, isFeatured, clonedFromId, checkinSecret,
            rounds, faqs, prizes, judges, sponsors, customFields,
            ...eventData
        } = source;

        const cloned = await prisma.event.create({
            data: {
                ...eventData,
                title: `${source.title} (Copy)`,
                status: 'draft',
                clonedFromId: sourceId,
                registrationStart: null,
                registrationEnd: null,
                eventStart: null,
                eventEnd: null,
            },
        });

        // Clone sub-resources
        if (rounds.length > 0) {
            await prisma.eventRound.createMany({
                data: rounds.map(({ id, eventId, ...r }) => ({ ...r, eventId: cloned.id })),
            });
        }
        if (faqs.length > 0) {
            await prisma.eventFaq.createMany({
                data: faqs.map(({ id, eventId, ...f }) => ({ ...f, eventId: cloned.id })),
            });
        }
        if (prizes.length > 0) {
            await prisma.eventPrize.createMany({
                data: prizes.map(({ id, eventId, ...p }) => ({ ...p, eventId: cloned.id })),
            });
        }
        if (judges.length > 0) {
            await prisma.eventJudge.createMany({
                data: judges.map(({ id, eventId, ...j }) => ({ ...j, eventId: cloned.id })),
            });
        }
        if (sponsors.length > 0) {
            await prisma.eventSponsor.createMany({
                data: sponsors.map(({ id, eventId, ...s }) => ({ ...s, eventId: cloned.id })),
            });
        }
        if (customFields.length > 0) {
            await prisma.customFormField.createMany({
                data: customFields.map(({ id, eventId, ...c }) => ({ ...c, eventId: cloned.id })),
            });
        }

        res.status(201).json({ message: 'Event cloned as draft.', event: cloned });
    } catch (err) {
        console.error('Clone event error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = {
    listEvents,
    getFeaturedEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    getEventStats,
    getEventRounds,
    addEventRound,
    getEventFaqs,
    addEventFaq,
    getEventJudges,
    addEventJudge,
    getEventSponsors,
    addEventSponsor,
    getEventPrizes,
    addEventPrize,
    getAnnouncements,
    postAnnouncement,
    cloneEvent,
};

