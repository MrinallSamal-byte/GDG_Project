const router = require('express').Router();
const portfolioCtrl = require('../controllers/portfolioController');

// Public portfolio
router.get('/:userId/portfolio', portfolioCtrl.getPortfolio);

module.exports = router;
