const prisma = require('../config/db');

// E14: Portfolio Builder — auto-generate from participated events

// GET /api/v1/users/:userId/portfolio
exports.getPortfolio = async (req, res, next) => {
    try {
        const userId = parseInt(req.params.userId);

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                fullName: true,
                bio: true,
                collegeName: true,
                branch: true,
                yearOfStudy: true,
                profilePicture: true,
                githubUrl: true,
                linkedinUrl: true,
                portfolioUrl: true,
                techStacks: {
                    orderBy: [{ isPrimary: 'desc' }, { proficiency: 'desc' }],
                },
            },
        });

        if (!user) return res.status(404).json({ error: 'User not found.' });

        // Events participated in
        const registrations = await prisma.registration.findMany({
            where: { userId, status: 'confirmed' },
            include: {
                event: {
                    select: {
                        id: true,
                        title: true,
                        category: true,
                        bannerImage: true,
                        eventStart: true,
                        eventEnd: true,
                        status: true,
                    },
                },
                team: { select: { teamName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Certificates earned
        const certificates = await prisma.certificate.findMany({
            where: { userId },
            include: {
                event: { select: { id: true, title: true } },
            },
            orderBy: { issuedAt: 'desc' },
        });

        // Submissions made
        const submissions = await prisma.submission.findMany({
            where: { userId },
            include: {
                event: { select: { id: true, title: true } },
                scores: {
                    include: { criteria: { select: { name: true, maxScore: true } } },
                },
            },
            orderBy: { submittedAt: 'desc' },
        });

        // Teams led
        const teamsLed = await prisma.team.findMany({
            where: { leaderId: userId },
            include: {
                event: { select: { id: true, title: true } },
                _count: { select: { members: true } },
            },
        });

        // Stats
        const stats = {
            totalEvents: registrations.length,
            totalCertificates: certificates.length,
            totalSubmissions: submissions.length,
            teamsLed: teamsLed.length,
            eventsByCategory: {},
        };

        registrations.forEach((r) => {
            const cat = r.event.category;
            stats.eventsByCategory[cat] = (stats.eventsByCategory[cat] || 0) + 1;
        });

        res.json({
            user,
            registrations,
            certificates,
            submissions,
            teamsLed,
            stats,
        });
    } catch (err) {
        next(err);
    }
};
