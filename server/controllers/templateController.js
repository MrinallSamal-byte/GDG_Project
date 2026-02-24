const prisma = require('../config/db');

// E16: Event Templates

const defaultTemplates = [
    {
        name: 'Hackathon (24hr)',
        description: 'Classic 24-hour hackathon with team formation, submission, and judging.',
        category: 'hackathon',
        templateData: {
            participationType: 'team',
            minTeamSize: 2,
            maxTeamSize: 4,
            allowTeamCreation: true,
            allowJoinRequests: true,
            hasParticipationCert: true,
            hasMeritCert: true,
            registrationFee: 0,
            suggestedRounds: [
                { roundName: 'Idea Pitching', roundNumber: 1 },
                { roundName: 'Build Phase', roundNumber: 2 },
                { roundName: 'Demo & Judging', roundNumber: 3 },
            ],
            suggestedCriteria: [
                { name: 'Innovation', maxScore: 10, weight: 1.5 },
                { name: 'Technical Complexity', maxScore: 10, weight: 1.2 },
                { name: 'UI/UX', maxScore: 10, weight: 1.0 },
                { name: 'Presentation', maxScore: 10, weight: 0.8 },
            ],
        },
    },
    {
        name: 'Coding Contest',
        description: 'Competitive programming contest with timed rounds.',
        category: 'coding_contest',
        templateData: {
            participationType: 'individual',
            hasParticipationCert: true,
            registrationFee: 0,
            mode: 'online',
            suggestedRounds: [
                { roundName: 'Qualifying Round', roundNumber: 1 },
                { roundName: 'Final Round', roundNumber: 2 },
            ],
        },
    },
    {
        name: 'Workshop',
        description: 'Hands-on workshop with registration and attendance tracking.',
        category: 'workshop',
        templateData: {
            participationType: 'individual',
            hasParticipationCert: true,
            registrationFee: 0,
        },
    },
    {
        name: 'Design Sprint',
        description: 'UI/UX design challenge with submission and judging.',
        category: 'design',
        templateData: {
            participationType: 'both',
            minTeamSize: 1,
            maxTeamSize: 3,
            hasParticipationCert: true,
            hasMeritCert: true,
            suggestedCriteria: [
                { name: 'Creativity', maxScore: 10, weight: 1.5 },
                { name: 'Usability', maxScore: 10, weight: 1.3 },
                { name: 'Visual Appeal', maxScore: 10, weight: 1.0 },
                { name: 'Feasibility', maxScore: 10, weight: 0.7 },
            ],
        },
    },
    {
        name: 'Quiz Competition',
        description: 'Multi-round quiz with leaderboard.',
        category: 'quiz',
        templateData: {
            participationType: 'individual',
            hasParticipationCert: false,
            hasMeritCert: true,
            suggestedRounds: [
                { roundName: 'Prelims', roundNumber: 1 },
                { roundName: 'Semifinals', roundNumber: 2 },
                { roundName: 'Finals', roundNumber: 3 },
            ],
        },
    },
];

// GET /api/v1/event-templates
exports.getTemplates = async (req, res, next) => {
    try {
        const templates = await prisma.eventTemplate.findMany({
            where: { isPublic: true },
            orderBy: { createdAt: 'asc' },
        });

        res.json({ templates });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/event-templates/:id
exports.getTemplateById = async (req, res, next) => {
    try {
        const template = await prisma.eventTemplate.findUnique({
            where: { id: parseInt(req.params.id) },
        });

        if (!template) return res.status(404).json({ error: 'Template not found.' });
        res.json({ template });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/event-templates  (admin — create custom template)
exports.createTemplate = async (req, res, next) => {
    try {
        const { name, description, category, templateData, isPublic } = req.body;

        const template = await prisma.eventTemplate.create({
            data: {
                name,
                description,
                category: category || 'other',
                templateData,
                isPublic: isPublic ?? true,
            },
        });

        res.status(201).json({ template });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/event-templates/seed  (admin — seed default templates)
exports.seedDefaults = async (req, res, next) => {
    try {
        const existing = await prisma.eventTemplate.count({ where: { createdBySystem: true } });
        if (existing > 0) {
            return res.json({ message: 'Default templates already seeded.', count: existing });
        }

        const created = await Promise.all(
            defaultTemplates.map((t) =>
                prisma.eventTemplate.create({
                    data: { ...t, createdBySystem: true },
                })
            )
        );

        res.status(201).json({ seeded: created.length, templates: created });
    } catch (err) {
        next(err);
    }
};

// DELETE /api/v1/event-templates/:id  (admin)
exports.deleteTemplate = async (req, res, next) => {
    try {
        await prisma.eventTemplate.delete({ where: { id: parseInt(req.params.id) } });
        res.json({ message: 'Template deleted.' });
    } catch (err) {
        next(err);
    }
};
