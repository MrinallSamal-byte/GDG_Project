const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { registrationSchema } = require('../validators/schemas');
const registrationController = require('../controllers/registrationController');

router.get('/:id/registrations', registrationController.getEventRegistrations);
router.post('/:id/register', authenticate, validate(registrationSchema), registrationController.registerForEvent);

// Standalone registration routes (not event-scoped)
const standAloneRouter = express.Router();
standAloneRouter.get('/:id', authenticate, registrationController.getRegistrationById);
standAloneRouter.delete('/:id', authenticate, registrationController.cancelRegistration);

module.exports = { eventRegistrationRoutes: router, registrationRoutes: standAloneRouter };
