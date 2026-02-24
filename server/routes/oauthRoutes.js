const router = require('express').Router();
const oauthCtrl = require('../controllers/oauthController');

// OAuth login (client sends token/code)
router.post('/oauth/google', oauthCtrl.googleAuth);
router.post('/oauth/github', oauthCtrl.githubAuth);

module.exports = router;
