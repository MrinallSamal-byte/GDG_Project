const prisma = require('../config/db');
const crypto = require('crypto');

// E2: Certificate Generation

const generateUniqueCode = () => {
    return 'CERT-' + crypto.randomBytes(6).toString('hex').toUpperCase();
};

// POST /api/v1/events/:eventId/certificates/generate  (organizer)
exports.generateCertificates = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const { certificateType } = req.body; // participation | merit | winner

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: {
                registrations: {
                    where: { status: 'confirmed' },
                    include: { user: { select: { id: true, fullName: true, email: true } } },
                },
            },
        });

        if (!event) return res.status(404).json({ error: 'Event not found.' });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the organizer can generate certificates.' });
        }

        const certs = [];
        for (const reg of event.registrations) {
            // Check if cert already exists
            const existing = await prisma.certificate.findFirst({
                where: { userId: reg.userId, eventId, certificateType },
            });
            if (existing) continue;

            const cert = await prisma.certificate.create({
                data: {
                    userId: reg.userId,
                    eventId,
                    certificateType,
                    uniqueCode: generateUniqueCode(),
                    // certificateUrl would be set after PDF generation
                    // In production: generate PDF using puppeteer/pdfkit, upload to S3, set URL
                },
            });

            // Notify user
            await prisma.notification.create({
                data: {
                    userId: reg.userId,
                    title: 'Certificate Available',
                    message: `Your ${certificateType} certificate for "${event.title}" is ready to download.`,
                    type: 'certificate',
                    referenceId: eventId,
                    referenceType: 'event',
                },
            });

            certs.push(cert);
        }

        res.json({ generated: certs.length, certificates: certs });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/certificates
exports.getEventCertificates = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const certificates = await prisma.certificate.findMany({
            where: { eventId },
            include: { user: { select: { id: true, fullName: true, email: true } } },
            orderBy: { issuedAt: 'desc' },
        });

        res.json({ certificates });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/certificates/my
exports.getMyCertificates = async (req, res, next) => {
    try {
        const certificates = await prisma.certificate.findMany({
            where: { userId: req.user.id },
            include: { event: { select: { id: true, title: true, bannerImage: true } } },
            orderBy: { issuedAt: 'desc' },
        });

        res.json({ certificates });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/certificates/verify/:code
exports.verifyCertificate = async (req, res, next) => {
    try {
        const cert = await prisma.certificate.findUnique({
            where: { uniqueCode: req.params.code },
            include: {
                user: { select: { fullName: true, collegeName: true } },
                event: { select: { title: true, eventStart: true, eventEnd: true } },
            },
        });

        if (!cert) return res.status(404).json({ error: 'Certificate not found.' });

        res.json({
            valid: true,
            certificate: {
                participantName: cert.user.fullName,
                college: cert.user.collegeName,
                eventTitle: cert.event.title,
                type: cert.certificateType,
                issuedAt: cert.issuedAt,
            },
        });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/certificates/:id/download
exports.downloadCertificate = async (req, res, next) => {
    try {
        const certId = parseInt(req.params.id);
        const cert = await prisma.certificate.findUnique({
            where: { id: certId },
            include: {
                user: { select: { fullName: true, collegeName: true } },
                event: { select: { title: true, eventStart: true, eventEnd: true, organizer: { select: { fullName: true } } } },
            },
        });

        if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
        if (cert.userId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        // In production, use PDFKit or Puppeteer to generate PDF:
        // const doc = new PDFDocument(...);
        // doc.pipe(res);
        // For now, return certificate data for client-side rendering
        res.json({
            certificate: {
                id: cert.id,
                uniqueCode: cert.uniqueCode,
                participantName: cert.user.fullName,
                college: cert.user.collegeName,
                eventTitle: cert.event.title,
                organizerName: cert.event.organizer.fullName,
                eventDate: cert.event.eventStart,
                type: cert.certificateType,
                issuedAt: cert.issuedAt,
            },
        });
    } catch (err) {
        next(err);
    }
};
