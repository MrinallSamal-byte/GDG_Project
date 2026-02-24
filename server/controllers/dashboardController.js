const prisma = require('../config/db');

// GET /api/v1/dashboard/my-events
const getMyEvents = async (req, res) => {
    try {
        const registrations = await prisma.registration.findMany({
            where: { userId: req.user.id, status: { not: 'cancelled' } },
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
                        mode: true,
                    },
                },
                team: { select: { id: true, teamName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ registrations });
    } catch (err) {
        console.error('Get my events error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/dashboard/my-teams
const getMyTeams = async (req, res) => {
    try {
        const memberships = await prisma.teamMember.findMany({
            where: { userId: req.user.id },
            include: {
                team: {
                    include: {
                        event: {
                            select: { id: true, title: true, status: true },
                        },
                        leader: {
                            select: { id: true, fullName: true },
                        },
                        _count: { select: { members: true } },
                    },
                },
            },
        });

        const teams = memberships.map((m) => ({
            teamId: m.team.id,
            teamName: m.team.teamName,
            roleInTeam: m.roleInTeam,
            isLeader: m.team.leader.id === req.user.id,
            memberCount: m.team._count.members,
            maxMembers: m.team.maxMembers,
            event: m.team.event,
        }));

        res.json({ teams });
    } catch (err) {
        console.error('Get my teams error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/dashboard/pending-requests
const getPendingRequests = async (req, res) => {
    try {
        // Requests the user has SENT
        const sentRequests = await prisma.teamJoinRequest.findMany({
            where: { userId: req.user.id, status: 'pending' },
            include: {
                team: {
                    select: {
                        id: true,
                        teamName: true,
                        event: { select: { id: true, title: true } },
                    },
                },
            },
        });

        // Requests the user has RECEIVED (as team leader)
        const receivedRequests = await prisma.teamJoinRequest.findMany({
            where: {
                team: { leaderId: req.user.id },
                status: 'pending',
            },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        profilePicture: true,
                        techStacks: true,
                    },
                },
                team: { select: { id: true, teamName: true } },
            },
        });

        res.json({ sentRequests, receivedRequests });
    } catch (err) {
        console.error('Get pending requests error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = { getMyEvents, getMyTeams, getPendingRequests };
