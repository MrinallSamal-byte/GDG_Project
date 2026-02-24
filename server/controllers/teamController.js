const prisma = require('../config/db');

// GET /api/v1/events/:id/teams
const getEventTeams = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);

        const teams = await prisma.team.findMany({
            where: { eventId },
            include: {
                leader: {
                    select: { id: true, fullName: true, profilePicture: true },
                },
                members: {
                    include: {
                        user: {
                            select: { id: true, fullName: true, profilePicture: true },
                        },
                    },
                },
                _count: { select: { members: true } },
            },
        });

        // Attach tech stacks for each member via their registration
        const teamsWithTech = await Promise.all(
            teams.map(async (team) => {
                const memberTechStacks = await prisma.registrationTechStack.findMany({
                    where: {
                        registration: {
                            eventId,
                            userId: { in: team.members.map((m) => m.userId) },
                        },
                    },
                });

                return {
                    ...team,
                    techStacks: memberTechStacks.map((ts) => ts.techName),
                };
            })
        );

        res.json({ teams: teamsWithTech });
    } catch (err) {
        console.error('Get event teams error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/events/:id/teams
const createTeam = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);
        const userId = req.user.id;
        const { teamName, maxMembers, isOpen } = req.body;

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) return res.status(404).json({ error: 'Event not found.' });

        if (event.participationType === 'individual') {
            return res.status(400).json({ error: 'This event does not support teams.' });
        }

        const team = await prisma.team.create({
            data: {
                eventId,
                teamName,
                leaderId: userId,
                maxMembers: Math.min(maxMembers, event.maxTeamSize || 10),
                isOpen: isOpen !== false,
            },
        });

        // Auto-add creator as first member
        await prisma.teamMember.create({
            data: {
                teamId: team.id,
                userId,
                roleInTeam: 'Team Leader',
            },
        });

        const io = req.app.get('io');
        if (io) {
            io.to(`event:${eventId}:teams`).emit('teamUpdate', {
                action: 'team_created',
                team: { id: team.id, name: team.teamName, memberCount: 1, maxMembers: team.maxMembers, isOpen: team.isOpen },
            });
        }

        res.status(201).json({ message: 'Team created.', team });
    } catch (err) {
        console.error('Create team error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/teams/:id
const getTeamById = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);

        const team = await prisma.team.findUnique({
            where: { id: teamId },
            include: {
                event: { select: { id: true, title: true, maxTeamSize: true } },
                leader: {
                    select: { id: true, fullName: true, email: true, profilePicture: true },
                },
                members: {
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
                    },
                },
                _count: { select: { members: true } },
            },
        });

        if (!team) return res.status(404).json({ error: 'Team not found.' });

        res.json({ team });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/teams/:id
const updateTeam = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const team = await prisma.team.findUnique({ where: { id: teamId } });

        if (!team) return res.status(404).json({ error: 'Team not found.' });
        if (team.leaderId !== req.user.id) {
            return res.status(403).json({ error: 'Only the team leader can edit team settings.' });
        }

        const updated = await prisma.team.update({
            where: { id: teamId },
            data: req.body,
        });

        res.json({ message: 'Team updated.', team: updated });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// DELETE /api/v1/teams/:id
const deleteTeam = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const team = await prisma.team.findUnique({ where: { id: teamId } });

        if (!team) return res.status(404).json({ error: 'Team not found.' });
        if (team.leaderId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the team leader can delete the team.' });
        }

        await prisma.team.delete({ where: { id: teamId } });

        res.json({ message: 'Team deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/teams/:id/members
const getTeamMembers = async (req, res) => {
    try {
        const members = await prisma.teamMember.findMany({
            where: { teamId: parseInt(req.params.id) },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        profilePicture: true,
                        collegeName: true,
                        techStacks: true,
                    },
                },
            },
        });

        res.json({ members });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// DELETE /api/v1/teams/:id/members/:uid
const removeTeamMember = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const targetUserId = parseInt(req.params.uid);

        const team = await prisma.team.findUnique({ where: { id: teamId } });
        if (!team) return res.status(404).json({ error: 'Team not found.' });

        // Only the team leader can remove members, or a user can remove themselves
        if (team.leaderId !== req.user.id && req.user.id !== targetUserId) {
            return res.status(403).json({ error: 'Permission denied.' });
        }

        if (team.leaderId === targetUserId) {
            return res.status(400).json({ error: 'Team leader cannot be removed. Transfer leadership first or delete the team.' });
        }

        await prisma.teamMember.deleteMany({
            where: { teamId, userId: targetUserId },
        });

        // Add a system message in team chat
        await prisma.message.create({
            data: {
                teamId,
                senderId: req.user.id,
                content: `A member has left the team.`,
                messageType: 'system',
            },
        });

        const io = req.app.get('io');
        if (io) {
            io.to(`event:${team.eventId}:teams`).emit('teamUpdate', {
                action: 'member_left',
                team: { id: teamId },
            });
        }

        res.json({ message: 'Member removed from team.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/teams/:id/join-requests
const sendJoinRequest = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);
        const userId = req.user.id;

        const team = await prisma.team.findUnique({
            where: { id: teamId },
            include: { _count: { select: { members: true } } },
        });

        if (!team) return res.status(404).json({ error: 'Team not found.' });
        if (!team.isOpen) return res.status(400).json({ error: 'This team is not accepting join requests.' });
        if (team._count.members >= team.maxMembers) {
            return res.status(400).json({ error: 'This team is already full.' });
        }

        // Check if user already sent a pending request
        const existing = await prisma.teamJoinRequest.findFirst({
            where: { teamId, userId, status: 'pending' },
        });
        if (existing) {
            return res.status(409).json({ error: 'You already have a pending request for this team.' });
        }

        const joinRequest = await prisma.teamJoinRequest.create({
            data: {
                teamId,
                userId,
                message: req.body.message || null,
            },
        });

        // Notify team leader
        await prisma.notification.create({
            data: {
                userId: team.leaderId,
                title: 'New Join Request',
                message: `${req.user.fullName} wants to join your team "${team.teamName}".`,
                type: 'join_request',
                referenceId: teamId,
                referenceType: 'team',
            },
        });

        const io = req.app.get('io');
        if (io) {
            io.to(`team:${teamId}:requests`).emit('joinRequest', {
                action: 'new_request',
                request: {
                    id: joinRequest.id,
                    userId,
                    userName: req.user.fullName,
                    message: joinRequest.message,
                },
            });

            io.to(`user:${team.leaderId}`).emit('notification', {
                title: 'New Join Request',
                type: 'join_request',
            });
        }

        res.status(201).json({ message: 'Join request sent.', joinRequest });
    } catch (err) {
        console.error('Send join request error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/teams/:id/join-requests
const getJoinRequests = async (req, res) => {
    try {
        const teamId = parseInt(req.params.id);

        const team = await prisma.team.findUnique({ where: { id: teamId } });
        if (!team) return res.status(404).json({ error: 'Team not found.' });
        if (team.leaderId !== req.user.id) {
            return res.status(403).json({ error: 'Only the team leader can view join requests.' });
        }

        const requests = await prisma.teamJoinRequest.findMany({
            where: { teamId },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        collegeName: true,
                        profilePicture: true,
                        techStacks: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ requests });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/join-requests/:id/approve
const approveJoinRequest = async (req, res) => {
    try {
        const requestId = parseInt(req.params.id);

        const joinRequest = await prisma.teamJoinRequest.findUnique({
            where: { id: requestId },
            include: {
                team: { include: { _count: { select: { members: true } } } },
            },
        });

        if (!joinRequest) return res.status(404).json({ error: 'Request not found.' });
        if (joinRequest.team.leaderId !== req.user.id) {
            return res.status(403).json({ error: 'Only the team leader can approve requests.' });
        }
        if (joinRequest.status !== 'pending') {
            return res.status(400).json({ error: 'This request has already been processed.' });
        }
        if (joinRequest.team._count.members >= joinRequest.team.maxMembers) {
            return res.status(400).json({ error: 'Team is already full.' });
        }

        // Update request status
        await prisma.teamJoinRequest.update({
            where: { id: requestId },
            data: { status: 'approved', respondedAt: new Date() },
        });

        // Add user to team
        await prisma.teamMember.create({
            data: {
                teamId: joinRequest.teamId,
                userId: joinRequest.userId,
                roleInTeam: 'Member',
            },
        });

        // Auto-close team if full
        const newMemberCount = joinRequest.team._count.members + 1;
        if (newMemberCount >= joinRequest.team.maxMembers) {
            await prisma.team.update({
                where: { id: joinRequest.teamId },
                data: { isOpen: false },
            });
        }

        // System message in team chat
        const joinedUser = await prisma.user.findUnique({
            where: { id: joinRequest.userId },
            select: { fullName: true },
        });

        await prisma.message.create({
            data: {
                teamId: joinRequest.teamId,
                senderId: joinRequest.userId,
                content: `${joinedUser.fullName} has joined the team!`,
                messageType: 'system',
            },
        });

        // Notify the user who was approved
        await prisma.notification.create({
            data: {
                userId: joinRequest.userId,
                title: 'Join Request Approved',
                message: `Your request to join "${joinRequest.team.teamName}" has been approved!`,
                type: 'request_approved',
                referenceId: joinRequest.teamId,
                referenceType: 'team',
            },
        });

        const io = req.app.get('io');
        if (io) {
            io.to(`team:${joinRequest.teamId}:requests`).emit('joinRequest', {
                action: 'approved',
                request: { id: requestId, userId: joinRequest.userId },
            });

            io.to(`user:${joinRequest.userId}`).emit('notification', {
                title: 'Join Request Approved',
                type: 'request_approved',
            });

            io.to(`event:${joinRequest.team.eventId}:teams`).emit('teamUpdate', {
                action: 'member_joined',
                team: { id: joinRequest.teamId, memberCount: newMemberCount },
            });
        }

        res.json({ message: 'Join request approved.' });
    } catch (err) {
        console.error('Approve join request error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/join-requests/:id/decline
const declineJoinRequest = async (req, res) => {
    try {
        const requestId = parseInt(req.params.id);

        const joinRequest = await prisma.teamJoinRequest.findUnique({
            where: { id: requestId },
            include: { team: true },
        });

        if (!joinRequest) return res.status(404).json({ error: 'Request not found.' });
        if (joinRequest.team.leaderId !== req.user.id) {
            return res.status(403).json({ error: 'Only the team leader can decline requests.' });
        }

        await prisma.teamJoinRequest.update({
            where: { id: requestId },
            data: { status: 'declined', respondedAt: new Date() },
        });

        await prisma.notification.create({
            data: {
                userId: joinRequest.userId,
                title: 'Join Request Declined',
                message: `Your request to join "${joinRequest.team.teamName}" was declined.`,
                type: 'request_declined',
                referenceId: joinRequest.teamId,
                referenceType: 'team',
            },
        });

        const io = req.app.get('io');
        if (io) {
            io.to(`user:${joinRequest.userId}`).emit('notification', {
                title: 'Join Request Declined',
                type: 'request_declined',
            });
        }

        res.json({ message: 'Join request declined.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = {
    getEventTeams,
    createTeam,
    getTeamById,
    updateTeam,
    deleteTeam,
    getTeamMembers,
    removeTeamMember,
    sendJoinRequest,
    getJoinRequests,
    approveJoinRequest,
    declineJoinRequest,
};
