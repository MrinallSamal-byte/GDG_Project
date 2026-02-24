const prisma = require('../config/db');
const crypto = require('crypto');

// E11: QR Code Check-in & E17: Attendance Tracking

// POST /api/v1/events/:eventId/checkin/setup  (organizer — generate QR secret)
exports.setupCheckin = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const event = await prisma.event.findUnique({ where: { id: eventId } });

        if (!event) return res.status(404).json({ error: 'Event not found.' });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only organizer can setup check-in.' });
        }

        const secret = crypto.randomBytes(32).toString('hex');
        await prisma.event.update({
            where: { id: eventId },
            data: { checkinSecret: secret },
        });

        // QR code data: JSON with eventId and secret
        const qrData = JSON.stringify({ eventId, secret });

        res.json({ qrData, secret, message: 'Use this data to generate a QR code on the client.' });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/events/:eventId/checkin  (participant scans QR)
exports.checkin = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { secret } = req.body;
        const userId = req.user.id;

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) return res.status(404).json({ error: 'Event not found.' });

        // Verify QR secret
        if (event.checkinSecret !== secret) {
            return res.status(400).json({ error: 'Invalid check-in code.' });
        }

        // Verify registration
        const registration = await prisma.registration.findFirst({
            where: { eventId, userId, status: 'confirmed' },
        });
        if (!registration) {
            return res.status(403).json({ error: 'You are not registered for this event.' });
        }

        // Create attendance record
        const record = await prisma.attendanceRecord.upsert({
            where: { eventId_userId: { eventId, userId } },
            create: {
                eventId,
                userId,
                status: 'present',
                checkedInVia: 'qr',
            },
            update: {
                status: 'present',
                checkedInVia: 'qr',
                checkedInAt: new Date(),
            },
        });

        res.json({ attendance: record, message: 'Checked in successfully!' });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/events/:eventId/attendance  (organizer — manual mark)
exports.markAttendance = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { userId, status } = req.body;

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only organizer can mark attendance.' });
        }

        const record = await prisma.attendanceRecord.upsert({
            where: { eventId_userId: { eventId, userId: parseInt(userId) } },
            create: {
                eventId,
                userId: parseInt(userId),
                status: status || 'present',
                checkedInVia: 'manual',
            },
            update: {
                status: status || 'present',
                checkedInVia: 'manual',
                checkedInAt: new Date(),
            },
        });

        res.json({ attendance: record });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/events/:eventId/attendance/bulk  (organizer — bulk mark)
exports.bulkMarkAttendance = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { records } = req.body; // [{ userId, status }]

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        const results = [];
        for (const r of records) {
            const record = await prisma.attendanceRecord.upsert({
                where: { eventId_userId: { eventId, userId: r.userId } },
                create: {
                    eventId,
                    userId: r.userId,
                    status: r.status || 'present',
                    checkedInVia: 'manual',
                },
                update: { status: r.status || 'present' },
            });
            results.push(record);
        }

        res.json({ updated: results.length, records: results });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/attendance
exports.getAttendance = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const records = await prisma.attendanceRecord.findMany({
            where: { eventId },
            include: {
                user: { select: { id: true, fullName: true, email: true, collegeName: true, profilePicture: true } },
            },
            orderBy: { checkedInAt: 'desc' },
        });

        const stats = {
            total: records.length,
            present: records.filter((r) => r.status === 'present').length,
            absent: records.filter((r) => r.status === 'absent').length,
            late: records.filter((r) => r.status === 'late').length,
        };

        res.json({ records, stats });
    } catch (err) {
        next(err);
    }
};
