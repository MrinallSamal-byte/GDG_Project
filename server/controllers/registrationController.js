const prisma = require('../config/db');
const { generateRegistrationId } = require('../utils/helpers');
const { sendRegistrationConfirmation } = require('../utils/emailService');

// POST /api/v1/events/:id/register
const registerForEvent = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);
        const userId = req.user.id;

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) return res.status(404).json({ error: 'Event not found.' });

        if (event.status !== 'published') {
            return res.status(400).json({ error: 'Registration is not open for this event.' });
        }

        if (event.registrationEnd && new Date(event.registrationEnd) < new Date()) {
            return res.status(400).json({ error: 'Registration deadline has passed.' });
        }

        // Check if the user already registered
        const existingReg = await prisma.registration.findFirst({
            where: { eventId, userId, status: { not: 'cancelled' } },
        });
        if (existingReg) {
            return res.status(409).json({ error: 'You are already registered for this event.' });
        }

        // Check capacity
        if (event.maxParticipants) {
            const count = await prisma.registration.count({
                where: { eventId, status: 'confirmed' },
            });
            if (count >= event.maxParticipants) {
                return res.status(400).json({ error: 'This event has reached its maximum capacity.' });
            }
        }

        const {
            registrationType,
            teamName,
            maxMembers,
            isOpen,
            lookingForTeam,
            preferredRole,
            techStacks,
            customResponses,
        } = req.body;

        const registrationId = generateRegistrationId();
        let teamId = req.body.teamId || null;

        // If user is creating a new team
        if (registrationType === 'team' && teamName && !teamId) {
            const team = await prisma.team.create({
                data: {
                    eventId,
                    teamName,
                    leaderId: userId,
                    maxMembers: maxMembers || event.maxTeamSize || 4,
                    isOpen: isOpen !== false,
                },
            });

            // Add the leader as first member
            await prisma.teamMember.create({
                data: {
                    teamId: team.id,
                    userId,
                    roleInTeam: preferredRole || 'Team Leader',
                },
            });

            teamId = team.id;

            // Emit team creation event
            const io = req.app.get('io');
            if (io) {
                io.to(`event:${eventId}:teams`).emit('teamUpdate', {
                    action: 'team_created',
                    team: {
                        id: team.id,
                        name: team.teamName,
                        memberCount: 1,
                        maxMembers: team.maxMembers,
                        isOpen: team.isOpen,
                    },
                });
            }
        }

        // Create the registration record
        const registration = await prisma.registration.create({
            data: {
                eventId,
                userId,
                teamId,
                registrationType,
                status: 'confirmed',
                registrationId,
                lookingForTeam: lookingForTeam || false,
                preferredRole: preferredRole || null,
            },
        });

        // Save tech stacks for this registration
        if (techStacks && techStacks.length > 0) {
            await prisma.registrationTechStack.createMany({
                data: techStacks.map((ts) => ({
                    registrationId: registration.id,
                    techName: ts.techName,
                    isPrimary: ts.isPrimary,
                })),
            });
        }

        // Save responses to custom form fields
        if (customResponses && customResponses.length > 0) {
            await prisma.registrationResponse.createMany({
                data: customResponses.map((cr) => ({
                    registrationId: registration.id,
                    fieldId: cr.fieldId,
                    responseValue: cr.responseValue || null,
                    fileUrl: cr.fileUrl || null,
                })),
            });
        }

        // Create notification
        await prisma.notification.create({
            data: {
                userId,
                title: 'Registration Confirmed',
                message: `You've successfully registered for "${event.title}". Your ID: ${registrationId}`,
                type: 'registration',
                referenceId: eventId,
                referenceType: 'event',
            },
        });

        // Send confirmation email
        const user = await prisma.user.findUnique({ where: { id: userId } });
        await sendRegistrationConfirmation(user.email, event.title, registrationId);

        // Emit registration update via Socket.IO
        const io = req.app.get('io');
        if (io) {
            const regCount = await prisma.registration.count({
                where: { eventId, status: 'confirmed' },
            });

            io.to(`event:${eventId}:registrations`).emit('registrationUpdate', {
                registrationCount: regCount,
                newParticipant: {
                    name: user.fullName,
                    college: user.collegeName,
                    type: registrationType,
                },
            });
        }

        res.status(201).json({
            message: 'Registration successful!',
            registration: {
                id: registration.id,
                registrationId,
                eventId,
                teamId,
                status: 'confirmed',
            },
        });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/events/:id/registrations
const getEventRegistrations = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);
        const { page, limit } = req.query;
        const pagination = require('../utils/helpers').paginate(page, limit);

        const [registrations, total] = await Promise.all([
            prisma.registration.findMany({
                where: { eventId },
                skip: pagination.skip,
                take: pagination.take,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: {
                        select: {
                            id: true,
                            fullName: true,
                            email: true,
                            collegeName: true,
                            profilePicture: true,
                        },
                    },
                    team: {
                        select: { id: true, teamName: true },
                    },
                    techStacks: true,
                },
            }),
            prisma.registration.count({ where: { eventId } }),
        ]);

        res.json({
            registrations,
            pagination: require('../utils/helpers').buildPaginationMeta(total, pagination.page, pagination.limit),
        });
    } catch (err) {
        console.error('Get event registrations error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/registrations/:id
const getRegistrationById = async (req, res) => {
    try {
        const registration = await prisma.registration.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                event: { select: { id: true, title: true, category: true } },
                user: {
                    select: { id: true, fullName: true, email: true, collegeName: true },
                },
                team: { select: { id: true, teamName: true } },
                techStacks: true,
                responses: {
                    include: {
                        field: { select: { fieldLabel: true, fieldType: true } },
                    },
                },
            },
        });

        if (!registration) {
            return res.status(404).json({ error: 'Registration not found.' });
        }

        res.json({ registration });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// DELETE /api/v1/registrations/:id
const cancelRegistration = async (req, res) => {
    try {
        const regId = parseInt(req.params.id);

        const registration = await prisma.registration.findUnique({ where: { id: regId } });
        if (!registration) {
            return res.status(404).json({ error: 'Registration not found.' });
        }

        if (registration.userId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'You can only cancel your own registration.' });
        }

        await prisma.registration.update({
            where: { id: regId },
            data: { status: 'cancelled' },
        });

        res.json({ message: 'Registration cancelled.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = {
    registerForEvent,
    getEventRegistrations,
    getRegistrationById,
    cancelRegistration,
};
