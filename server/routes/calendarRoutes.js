const router = require('express').Router();
const calendarCtrl = require('../controllers/calendarController');

// Download .ics file
router.get('/:eventId/calendar', calendarCtrl.getCalendarFile);

// Get Google Calendar URL
router.get('/:eventId/calendar/google', calendarCtrl.getGoogleCalendarUrl);

module.exports = router;
