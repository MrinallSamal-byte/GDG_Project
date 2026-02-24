const prisma = require('../config/db');

// GET /api/v1/events/:id/form-fields
const getFormFields = async (req, res) => {
    try {
        const fields = await prisma.customFormField.findMany({
            where: { eventId: parseInt(req.params.id) },
            orderBy: { displayOrder: 'asc' },
        });
        res.json({ fields });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/events/:id/form-fields
const createFormField = async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);

        // Verify organizer owns this event
        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) return res.status(404).json({ error: 'Event not found.' });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only the event organizer can manage form fields.' });
        }

        const field = await prisma.customFormField.create({
            data: { eventId, ...req.body },
        });

        res.status(201).json({ field });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/events/:id/form-fields/:fid
const updateFormField = async (req, res) => {
    try {
        const fieldId = parseInt(req.params.fid);

        const field = await prisma.customFormField.findUnique({ where: { id: fieldId } });
        if (!field) return res.status(404).json({ error: 'Form field not found.' });

        const event = await prisma.event.findUnique({ where: { id: field.eventId } });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Permission denied.' });
        }

        const updated = await prisma.customFormField.update({
            where: { id: fieldId },
            data: req.body,
        });

        res.json({ field: updated });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// DELETE /api/v1/events/:id/form-fields/:fid
const deleteFormField = async (req, res) => {
    try {
        const fieldId = parseInt(req.params.fid);

        const field = await prisma.customFormField.findUnique({ where: { id: fieldId } });
        if (!field) return res.status(404).json({ error: 'Form field not found.' });

        const event = await prisma.event.findUnique({ where: { id: field.eventId } });
        if (event.organizerId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Permission denied.' });
        }

        await prisma.customFormField.delete({ where: { id: fieldId } });

        res.json({ message: 'Form field deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = { getFormFields, createFormField, updateFormField, deleteFormField };
