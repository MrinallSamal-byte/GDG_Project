const prisma = require('../config/db');
const crypto = require('crypto');

// E1: Payment Integration (Razorpay)
// In production, require('razorpay') and initialize with keys

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

// POST /api/v1/payments/initiate
exports.initiatePayment = async (req, res, next) => {
    try {
        const { eventId, registrationId } = req.body;
        const userId = req.user.id;

        const registration = await prisma.registration.findFirst({
            where: { id: registrationId, userId, eventId },
            include: { event: true },
        });

        if (!registration) {
            return res.status(404).json({ error: 'Registration not found.' });
        }

        const amount = Number(registration.event.registrationFee);
        if (amount <= 0) {
            return res.status(400).json({ error: 'This event is free. No payment required.' });
        }

        // Check for existing pending/completed payment
        const existing = await prisma.payment.findUnique({
            where: { registrationId },
        });
        if (existing && existing.status === 'completed') {
            return res.status(400).json({ error: 'Payment already completed.' });
        }

        // In production, create Razorpay order:
        // const razorpay = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
        // const order = await razorpay.orders.create({ amount: amount * 100, currency: 'INR', receipt: `reg_${registrationId}` });
        const mockOrderId = `order_${crypto.randomBytes(12).toString('hex')}`;

        const payment = existing
            ? await prisma.payment.update({
                where: { id: existing.id },
                data: { gatewayOrderId: mockOrderId, status: 'pending' },
            })
            : await prisma.payment.create({
                data: {
                    userId,
                    eventId,
                    registrationId,
                    amount,
                    currency: 'INR',
                    gatewayOrderId: mockOrderId,
                    status: 'pending',
                },
            });

        res.status(200).json({
            payment,
            razorpayConfig: {
                key: RAZORPAY_KEY_ID,
                orderId: mockOrderId,
                amount: amount * 100,
                currency: 'INR',
                name: 'CampusArena',
                description: `Registration for ${registration.event.title}`,
            },
        });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/payments/verify
exports.verifyPayment = async (req, res, next) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        // Verify signature
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', RAZORPAY_KEY_SECRET)
            .update(body)
            .digest('hex');

        const isValid = expectedSignature === razorpay_signature;

        const payment = await prisma.payment.findFirst({
            where: { gatewayOrderId: razorpay_order_id },
        });

        if (!payment) {
            return res.status(404).json({ error: 'Payment record not found.' });
        }

        if (isValid) {
            await prisma.payment.update({
                where: { id: payment.id },
                data: {
                    status: 'completed',
                    gatewayPaymentId: razorpay_payment_id,
                    gatewaySignature: razorpay_signature,
                },
            });

            // Confirm the registration
            await prisma.registration.update({
                where: { id: payment.registrationId },
                data: { status: 'confirmed' },
            });

            // Create notification
            await prisma.notification.create({
                data: {
                    userId: payment.userId,
                    title: 'Payment Successful',
                    message: 'Your payment has been confirmed and registration is complete.',
                    type: 'payment',
                    referenceId: payment.eventId,
                    referenceType: 'event',
                },
            });

            res.json({ success: true, message: 'Payment verified successfully.' });
        } else {
            await prisma.payment.update({
                where: { id: payment.id },
                data: { status: 'failed' },
            });

            res.status(400).json({ success: false, error: 'Payment verification failed.' });
        }
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/payments/my
exports.getMyPayments = async (req, res, next) => {
    try {
        const payments = await prisma.payment.findMany({
            where: { userId: req.user.id },
            include: { event: { select: { id: true, title: true } } },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ payments });
    } catch (err) {
        next(err);
    }
};
