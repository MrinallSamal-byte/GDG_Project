const express = require('express');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createTeamSchema, joinRequestSchema, messageSchema } = require('../validators/schemas');
const teamController = require('../controllers/teamController');
const messageController = require('../controllers/messageController');

// Event-scoped team routes
const eventTeamRoutes = express.Router();
eventTeamRoutes.get('/:id/teams', teamController.getEventTeams);
eventTeamRoutes.post('/:id/teams', authenticate, validate(createTeamSchema), teamController.createTeam);

// Standalone team routes
const teamRoutes = express.Router();
teamRoutes.get('/:id', teamController.getTeamById);
teamRoutes.put('/:id', authenticate, teamController.updateTeam);
teamRoutes.delete('/:id', authenticate, teamController.deleteTeam);

// Team member routes
teamRoutes.get('/:id/members', teamController.getTeamMembers);
teamRoutes.delete('/:id/members/:uid', authenticate, teamController.removeTeamMember);

// Join request routes
teamRoutes.post('/:id/join-requests', authenticate, validate(joinRequestSchema), teamController.sendJoinRequest);
teamRoutes.get('/:id/join-requests', authenticate, teamController.getJoinRequests);

// Messages
teamRoutes.get('/:id/messages', authenticate, messageController.getMessages);
teamRoutes.post('/:id/messages', authenticate, validate(messageSchema), messageController.sendMessage);

// Join request actions (not team-scoped)
const joinRequestRoutes = express.Router();
joinRequestRoutes.put('/:id/approve', authenticate, teamController.approveJoinRequest);
joinRequestRoutes.put('/:id/decline', authenticate, teamController.declineJoinRequest);

module.exports = { eventTeamRoutes, teamRoutes, joinRequestRoutes };
