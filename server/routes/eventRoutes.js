const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createEventSchema, announcementSchema } = require('../validators/schemas');
const eventController = require('../controllers/eventController');

// Core event endpoints
router.get('/', eventController.listEvents);
router.get('/featured', eventController.getFeaturedEvents);
router.get('/:id', eventController.getEventById);
router.post('/', authenticate, authorize('organizer', 'admin'), validate(createEventSchema), eventController.createEvent);
router.put('/:id', authenticate, authorize('organizer', 'admin'), eventController.updateEvent);
router.delete('/:id', authenticate, authorize('organizer', 'admin'), eventController.deleteEvent);
router.get('/:id/stats', authenticate, authorize('organizer', 'admin'), eventController.getEventStats);

// Sub-resources
router.get('/:id/rounds', eventController.getEventRounds);
router.post('/:id/rounds', authenticate, authorize('organizer', 'admin'), eventController.addEventRound);
router.get('/:id/faqs', eventController.getEventFaqs);
router.post('/:id/faqs', authenticate, authorize('organizer', 'admin'), eventController.addEventFaq);
router.get('/:id/judges', eventController.getEventJudges);
router.post('/:id/judges', authenticate, authorize('organizer', 'admin'), eventController.addEventJudge);
router.get('/:id/sponsors', eventController.getEventSponsors);
router.post('/:id/sponsors', authenticate, authorize('organizer', 'admin'), eventController.addEventSponsor);
router.get('/:id/prizes', eventController.getEventPrizes);
router.post('/:id/prizes', authenticate, authorize('organizer', 'admin'), eventController.addEventPrize);
router.get('/:id/announcements', eventController.getAnnouncements);
router.post('/:id/announcements', authenticate, authorize('organizer', 'admin'), validate(announcementSchema), eventController.postAnnouncement);

// E10: Clone event
router.post('/:id/clone', authenticate, authorize('organizer', 'admin'), eventController.cloneEvent);

module.exports = router;

