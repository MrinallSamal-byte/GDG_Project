const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const paymentCtrl = require('../controllers/paymentController');

// Initiate payment for a registration
router.post('/initiate', authenticate, paymentCtrl.initiatePayment);

// Verify payment (Razorpay callback)
router.post('/verify', authenticate, paymentCtrl.verifyPayment);

// Get my payment history
router.get('/my', authenticate, paymentCtrl.getMyPayments);

module.exports = router;
