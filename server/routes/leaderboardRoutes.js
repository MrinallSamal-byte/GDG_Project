const router = require('express').Router();
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const leaderboardCtrl = require('../controllers/leaderboardController');

// Get leaderboard for event (public, with optional auth for private boards)
router.get('/:eventId/leaderboard', optionalAuth, leaderboardCtrl.getLeaderboard);

// Create/update leaderboard (organizer)
router.post('/:eventId/leaderboard', authenticate, authorize('organizer', 'admin'), leaderboardCtrl.upsertLeaderboard);

// Add single entry (organizer)
router.post('/:eventId/leaderboard/entry', authenticate, authorize('organizer', 'admin'), leaderboardCtrl.addEntry);

module.exports = router;
