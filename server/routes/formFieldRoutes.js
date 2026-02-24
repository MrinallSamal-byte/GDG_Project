const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { formFieldSchema } = require('../validators/schemas');
const formFieldController = require('../controllers/formFieldController');

router.get('/:id/form-fields', formFieldController.getFormFields);
router.post('/:id/form-fields', authenticate, authorize('organizer', 'admin'), validate(formFieldSchema), formFieldController.createFormField);
router.put('/:id/form-fields/:fid', authenticate, authorize('organizer', 'admin'), formFieldController.updateFormField);
router.delete('/:id/form-fields/:fid', authenticate, authorize('organizer', 'admin'), formFieldController.deleteFormField);

module.exports = router;
