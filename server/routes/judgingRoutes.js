const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const judgingCtrl = require('../controllers/judgingController');

// Event-scoped judging criteria
router.post('/:eventId/criteria', authenticate, authorize('organizer', 'admin'), judgingCtrl.createCriteria);
router.get('/:eventId/criteria', authenticate, judgingCtrl.getCriteria);
router.get('/:eventId/judging/results', authenticate, judgingCtrl.getJudgingResults);

// Standalone
const judgingRoutes = require('express').Router();
judgingRoutes.delete('/criteria/:id', authenticate, authorize('organizer', 'admin'), judgingCtrl.deleteCriteria);
judgingRoutes.post('/submissions/:submissionId/score', authenticate, authorize('judge', 'organizer', 'admin'), judgingCtrl.scoreSubmission);

module.exports = { eventJudgingRoutes: router, judgingRoutes };
