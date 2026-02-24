const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const disCtrl = require('../controllers/discussionController');

// Event-scoped discussion threads
const eventDiscussionRoutes = require('express').Router();
eventDiscussionRoutes.get('/:eventId/discussions', disCtrl.getThreads);
eventDiscussionRoutes.post('/:eventId/discussions', authenticate, disCtrl.createThread);

// Standalone thread operations
router.get('/:threadId', disCtrl.getThread);
router.delete('/:threadId', authenticate, disCtrl.deleteThread);
router.put('/:threadId/pin', authenticate, authorize('organizer', 'admin'), disCtrl.togglePin);

// Replies
router.post('/:threadId/replies', authenticate, disCtrl.createReply);

module.exports = { eventDiscussionRoutes, discussionRoutes: router };
