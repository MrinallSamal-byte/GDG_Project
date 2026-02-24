const prisma = require('../config/db');

// E5: Judging System

// POST /api/v1/events/:eventId/criteria  (organizer — define judging criteria)
exports.createCriteria = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { name, description, maxScore, weight } = req.body;

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) return res.status(404).json({ error: 'Event not found.' });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the organizer can set criteria.' });
        }

        const criteria = await prisma.judgingCriteria.create({
            data: {
                eventId,
                name,
                description,
                maxScore: maxScore || 10,
                weight: weight || 1,
            },
        });

        res.status(201).json({ criteria });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/criteria
exports.getCriteria = async (req, res, next) => {
    try {
        const criteria = await prisma.judgingCriteria.findMany({
            where: { eventId: parseInt(req.params.eventId) },
        });

        res.json({ criteria });
    } catch (err) {
        next(err);
    }
};

// DELETE /api/v1/criteria/:id
exports.deleteCriteria = async (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        const criteria = await prisma.judgingCriteria.findUnique({
            where: { id },
            include: { event: true },
        });

        if (!criteria) return res.status(404).json({ error: 'Criteria not found.' });
        if (criteria.event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        await prisma.judgingCriteria.delete({ where: { id } });
        res.json({ message: 'Criteria deleted.' });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/submissions/:submissionId/score  (judge)
exports.scoreSubmission = async (req, res, next) => {
    try {
        const submissionId = parseInt(req.params.submissionId);
        const judgeId = req.user.id;
        const { scores } = req.body; // [{ criteriaId, score, feedback }]

        if (!scores || !Array.isArray(scores) || scores.length === 0) {
            return res.status(400).json({ error: 'Scores array is required.' });
        }

        const submission = await prisma.submission.findUnique({
            where: { id: submissionId },
            include: { event: { include: { judgingCriteria: true } } },
        });

        if (!submission) return res.status(404).json({ error: 'Submission not found.' });

        // Verify user is a judge (has judge role or is the event organizer)
        if (req.user.role !== 'judge' && req.user.role !== 'admin' && submission.event.organizerId !== req.user.id) {
            return res.status(403).json({ error: 'Only judges can score submissions.' });
        }

        const results = [];
        for (const s of scores) {
            // Validate criteria belongs to this event
            const criteria = submission.event.judgingCriteria.find((c) => c.id === s.criteriaId);
            if (!criteria) continue;

            // Validate score is within range
            const scoreVal = Math.min(Math.max(0, s.score), criteria.maxScore);

            const result = await prisma.submissionScore.upsert({
                where: {
                    submissionId_criteriaId_judgeId: {
                        submissionId,
                        criteriaId: s.criteriaId,
                        judgeId,
                    },
                },
                create: {
                    submissionId,
                    criteriaId: s.criteriaId,
                    judgeId,
                    score: scoreVal,
                    feedback: s.feedback || null,
                },
                update: {
                    score: scoreVal,
                    feedback: s.feedback || null,
                },
            });

            results.push(result);
        }

        // Update submission status
        await prisma.submission.update({
            where: { id: submissionId },
            data: { status: 'reviewed' },
        });

        res.json({ scores: results });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/judging/results
exports.getJudgingResults = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);

        const submissions = await prisma.submission.findMany({
            where: { eventId },
            include: {
                user: { select: { id: true, fullName: true } },
                team: { select: { teamName: true } },
                scores: {
                    include: {
                        criteria: true,
                        judge: { select: { fullName: true } },
                    },
                },
            },
        });

        const criteria = await prisma.judgingCriteria.findMany({ where: { eventId } });

        // Calculate weighted totals
        const ranked = submissions.map((sub) => {
            let weightedTotal = 0;
            let totalWeight = 0;

            criteria.forEach((c) => {
                const criteriaScores = sub.scores.filter((s) => s.criteriaId === c.id);
                if (criteriaScores.length > 0) {
                    const avg = criteriaScores.reduce((sum, s) => sum + Number(s.score), 0) / criteriaScores.length;
                    weightedTotal += avg * Number(c.weight);
                    totalWeight += Number(c.weight);
                }
            });

            return {
                ...sub,
                weightedScore: totalWeight > 0 ? (weightedTotal / totalWeight).toFixed(2) : 0,
            };
        });

        ranked.sort((a, b) => b.weightedScore - a.weightedScore);

        res.json({ results: ranked, criteria });
    } catch (err) {
        next(err);
    }
};
