const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const recCtrl = require('../controllers/teamRecommendationController');

// Get AI team recommendations for an event
router.get('/:eventId/team-recommendations', authenticate, recCtrl.getRecommendations);

module.exports = router;
