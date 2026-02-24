const prisma = require('../config/db');

// E3: Leaderboard System

// POST /api/v1/events/:eventId/leaderboard  (organizer — create/update)
exports.upsertLeaderboard = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { title, isPublic, entries } = req.body;

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) return res.status(404).json({ error: 'Event not found.' });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the organizer can manage leaderboards.' });
        }

        // Upsert leaderboard
        const leaderboard = await prisma.leaderboard.upsert({
            where: { eventId },
            create: { eventId, title: title || `${event.title} Leaderboard`, isPublic: isPublic ?? true },
            update: { title: title || undefined, isPublic: isPublic ?? undefined },
        });

        // If entries provided, replace all
        if (entries && Array.isArray(entries)) {
            // Delete existing entries
            await prisma.leaderboardEntry.deleteMany({ where: { leaderboardId: leaderboard.id } });

            // Sort by score descending and assign ranks
            const sorted = entries.sort((a, b) => b.score - a.score);
            const created = await Promise.all(
                sorted.map((entry, idx) =>
                    prisma.leaderboardEntry.create({
                        data: {
                            leaderboardId: leaderboard.id,
                            participantName: entry.participantName,
                            teamName: entry.teamName || null,
                            score: entry.score,
                            rank: idx + 1,
                            metadata: entry.metadata || null,
                        },
                    })
                )
            );

            return res.json({ leaderboard, entries: created });
        }

        res.json({ leaderboard });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/leaderboard
exports.getLeaderboard = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const leaderboard = await prisma.leaderboard.findUnique({
            where: { eventId },
            include: {
                entries: { orderBy: { rank: 'asc' } },
            },
        });

        if (!leaderboard) {
            return res.status(404).json({ error: 'No leaderboard for this event yet.' });
        }

        if (!leaderboard.isPublic) {
            // Check if user is organizer or admin
            if (!req.user || (req.user.id !== leaderboard.eventId && req.user.role !== 'admin')) {
                return res.status(403).json({ error: 'Leaderboard is not public.' });
            }
        }

        res.json({ leaderboard });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/events/:eventId/leaderboard/entry  (add single entry)
exports.addEntry = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { participantName, teamName, score, metadata } = req.body;

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the organizer can add entries.' });
        }

        let leaderboard = await prisma.leaderboard.findUnique({ where: { eventId } });
        if (!leaderboard) {
            leaderboard = await prisma.leaderboard.create({
                data: { eventId, title: `${event.title} Leaderboard` },
            });
        }

        const entry = await prisma.leaderboardEntry.create({
            data: {
                leaderboardId: leaderboard.id,
                participantName,
                teamName,
                score,
                metadata,
            },
        });

        // Re-rank all entries
        const allEntries = await prisma.leaderboardEntry.findMany({
            where: { leaderboardId: leaderboard.id },
            orderBy: { score: 'desc' },
        });
        await Promise.all(
            allEntries.map((e, idx) =>
                prisma.leaderboardEntry.update({ where: { id: e.id }, data: { rank: idx + 1 } })
            )
        );

        res.status(201).json({ entry });
    } catch (err) {
        next(err);
    }
};
