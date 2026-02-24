const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateProfileSchema, techStackSchema } = require('../validators/schemas');
const upload = require('../middleware/upload');
const userController = require('../controllers/userController');

router.get('/:id', userController.getUserProfile);
router.put('/:id', authenticate, validate(updateProfileSchema), userController.updateProfile);
router.put('/:id/tech-stacks', authenticate, validate(techStackSchema), userController.updateTechStacks);
router.post('/:id/avatar', authenticate, upload.single('avatar'), userController.uploadAvatar);

module.exports = router;
