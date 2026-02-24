const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const templateCtrl = require('../controllers/templateController');

// Get all public templates
router.get('/', templateCtrl.getTemplates);

// Get template by ID
router.get('/:id', templateCtrl.getTemplateById);

// Create template (admin/organizer)
router.post('/', authenticate, authorize('admin', 'organizer'), templateCtrl.createTemplate);

// Seed default templates (admin)
router.post('/seed', authenticate, authorize('admin'), templateCtrl.seedDefaults);

// Delete template (admin)
router.delete('/:id', authenticate, authorize('admin'), templateCtrl.deleteTemplate);

module.exports = router;
