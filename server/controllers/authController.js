const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { generateAccessToken, generateRefreshToken, generateRandomToken } = require('../utils/tokenService');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/emailService');

// POST /api/v1/auth/register
const register = async (req, res) => {
    try {
        const { fullName, email, password, phone, collegeName, branch, yearOfStudy } = req.body;

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ error: 'An account with this email already exists.' });
        }

        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);

        const user = await prisma.user.create({
            data: {
                fullName,
                email,
                passwordHash,
                phone: phone || null,
                collegeName: collegeName || null,
                branch: branch || null,
                yearOfStudy: yearOfStudy || null,
            },
            select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
                createdAt: true,
            },
        });

        // Generate a verification token and send the email
        const verificationToken = generateRandomToken();

        // Store the token in the sessions table for simplicity
        await prisma.session.create({
            data: {
                id: `verify_${verificationToken}`,
                userId: user.id,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
            },
        });

        await sendVerificationEmail(email, verificationToken);

        const accessToken = generateAccessToken(user.id);
        const refreshToken = generateRefreshToken(user.id);

        res.status(201).json({
            message: 'Account created successfully. Please verify your email.',
            user,
            accessToken,
            refreshToken,
        });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/auth/login
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                fullName: true,
                email: true,
                passwordHash: true,
                role: true,
                emailVerified: true,
                profilePicture: true,
            },
        });

        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const accessToken = generateAccessToken(user.id);
        const refreshToken = generateRefreshToken(user.id);

        // Don't send the hash back to the client
        const { passwordHash: _, ...userWithoutPassword } = user;

        res.json({
            message: 'Login successful.',
            user: userWithoutPassword,
            accessToken,
            refreshToken,
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/auth/logout
const logout = async (req, res) => {
    try {
        // In a more robust setup you'd invalidate the refresh token here.
        // For now, the client simply discards the token.
        res.json({ message: 'Logged out successfully.' });
    } catch (err) {
        console.error('Logout error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/auth/forgot-password
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });

        // Always respond with success to prevent email enumeration
        if (!user) {
            return res.json({ message: 'If an account with that email exists, a password reset link has been sent.' });
        }

        const resetToken = generateRandomToken();

        await prisma.session.create({
            data: {
                id: `reset_${resetToken}`,
                userId: user.id,
                expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
            },
        });

        await sendPasswordResetEmail(email, resetToken);

        res.json({ message: 'If an account with that email exists, a password reset link has been sent.' });
    } catch (err) {
        console.error('Forgot password error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/auth/reset-password
const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;

        const session = await prisma.session.findUnique({
            where: { id: `reset_${token}` },
        });

        if (!session || session.expiresAt < new Date()) {
            return res.status(400).json({ error: 'Invalid or expired reset token.' });
        }

        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);

        await prisma.user.update({
            where: { id: session.userId },
            data: { passwordHash },
        });

        // Clean up the used token
        await prisma.session.delete({ where: { id: session.id } });

        res.json({ message: 'Password reset successful. You can now log in with your new password.' });
    } catch (err) {
        console.error('Reset password error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/auth/verify-email/:token
const verifyEmail = async (req, res) => {
    try {
        const { token } = req.params;

        const session = await prisma.session.findUnique({
            where: { id: `verify_${token}` },
        });

        if (!session || session.expiresAt < new Date()) {
            return res.status(400).json({ error: 'Invalid or expired verification token.' });
        }

        await prisma.user.update({
            where: { id: session.userId },
            data: { emailVerified: true },
        });

        await prisma.session.delete({ where: { id: session.id } });

        res.json({ message: 'Email verified successfully.' });
    } catch (err) {
        console.error('Verify email error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// GET /api/v1/auth/me
const getMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                collegeName: true,
                branch: true,
                yearOfStudy: true,
                bio: true,
                profilePicture: true,
                githubUrl: true,
                linkedinUrl: true,
                portfolioUrl: true,
                role: true,
                emailVerified: true,
                createdAt: true,
                techStacks: true,
            },
        });

        res.json({ user });
    } catch (err) {
        console.error('Get me error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = {
    register,
    login,
    logout,
    forgotPassword,
    resetPassword,
    verifyEmail,
    getMe,
};
