const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

router.get('/my-events', authenticate, dashboardController.getMyEvents);
router.get('/my-teams', authenticate, dashboardController.getMyTeams);
router.get('/pending-requests', authenticate, dashboardController.getPendingRequests);

module.exports = router;
