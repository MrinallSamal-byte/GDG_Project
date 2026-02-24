const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const subCtrl = require('../controllers/submissionController');
const upload = require('../middleware/upload');

// Event-scoped submissions
const eventSubmissionRoutes = require('express').Router({ mergeParams: true });

// Create submission (authenticated participant)
eventSubmissionRoutes.post('/:eventId/submissions', authenticate, upload.single('file'), subCtrl.createSubmission);

// Get event submissions
eventSubmissionRoutes.get('/:eventId/submissions', authenticate, subCtrl.getEventSubmissions);

// Standalone submission routes
router.get('/:id', authenticate, subCtrl.getSubmissionById);
router.put('/:id', authenticate, upload.single('file'), subCtrl.updateSubmission);

module.exports = { eventSubmissionRoutes, submissionRoutes: router };
