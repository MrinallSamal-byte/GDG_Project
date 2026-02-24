const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const checkinCtrl = require('../controllers/checkinController');

// QR setup (organizer)
router.post('/:eventId/checkin/setup', authenticate, authorize('organizer', 'admin'), checkinCtrl.setupCheckin);

// QR check-in (participant)
router.post('/:eventId/checkin', authenticate, checkinCtrl.checkin);

// Manual attendance (organizer)
router.post('/:eventId/attendance', authenticate, authorize('organizer', 'admin'), checkinCtrl.markAttendance);

// Bulk attendance (organizer)
router.post('/:eventId/attendance/bulk', authenticate, authorize('organizer', 'admin'), checkinCtrl.bulkMarkAttendance);

// Get attendance list (organizer)
router.get('/:eventId/attendance', authenticate, checkinCtrl.getAttendance);

module.exports = router;
