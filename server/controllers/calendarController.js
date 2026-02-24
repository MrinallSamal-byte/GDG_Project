const prisma = require('../config/db');

// E12: Calendar Integration — Generate .ics file

// GET /api/v1/events/:eventId/calendar
exports.getCalendarFile = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: { organizer: { select: { fullName: true, email: true } } },
        });

        if (!event) return res.status(404).json({ error: 'Event not found.' });

        const formatDate = (d) => {
            if (!d) return '';
            return new Date(d).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };

        const uid = `event-${event.id}@campusarena.com`;
        const start = formatDate(event.eventStart);
        const end = formatDate(event.eventEnd || event.eventStart);
        const now = formatDate(new Date());

        const icsContent = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//CampusArena//Events//EN',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            `UID:${uid}`,
            `DTSTART:${start}`,
            `DTEND:${end}`,
            `DTSTAMP:${now}`,
            `SUMMARY:${event.title}`,
            `DESCRIPTION:${(event.description || '').replace(/\n/g, '\\n').substring(0, 500)}`,
            `LOCATION:${event.venue || event.platformLink || 'TBD'}`,
            `ORGANIZER;CN=${event.organizer.fullName}:mailto:${event.organizer.email || event.contactEmail}`,
            `URL:${process.env.CLIENT_URL}/events/${event.id}`,
            'STATUS:CONFIRMED',
            'BEGIN:VALARM',
            'TRIGGER:-PT30M',
            'ACTION:DISPLAY',
            `DESCRIPTION:${event.title} starts in 30 minutes`,
            'END:VALARM',
            'END:VEVENT',
            'END:VCALENDAR',
        ].join('\r\n');

        res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${event.title.replace(/\s+/g, '_')}.ics"`);
        res.send(icsContent);
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/events/:eventId/calendar/google  (redirect URL)
exports.getGoogleCalendarUrl = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const event = await prisma.event.findUnique({ where: { id: eventId } });

        if (!event) return res.status(404).json({ error: 'Event not found.' });

        const formatGCDate = (d) => {
            if (!d) return '';
            return new Date(d).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };

        const start = formatGCDate(event.eventStart);
        const end = formatGCDate(event.eventEnd || event.eventStart);

        const url = new URL('https://calendar.google.com/calendar/render');
        url.searchParams.set('action', 'TEMPLATE');
        url.searchParams.set('text', event.title);
        url.searchParams.set('dates', `${start}/${end}`);
        url.searchParams.set('details', (event.description || '').substring(0, 500));
        url.searchParams.set('location', event.venue || event.platformLink || '');
        url.searchParams.set('sf', 'true');

        res.json({ url: url.toString() });
    } catch (err) {
        next(err);
    }
};
