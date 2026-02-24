const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const certCtrl = require('../controllers/certificateController');

// Generate certificates for an event (organizer)
router.post('/events/:eventId/certificates/generate', authenticate, authorize('organizer', 'admin'), certCtrl.generateCertificates);

// Get certificates for an event
router.get('/events/:eventId/certificates', authenticate, certCtrl.getEventCertificates);

// Get my certificates
router.get('/my', authenticate, certCtrl.getMyCertificates);

// Verify certificate by code (public)
router.get('/verify/:code', certCtrl.verifyCertificate);

// Download certificate
router.get('/:id/download', authenticate, certCtrl.downloadCertificate);

module.exports = router;
