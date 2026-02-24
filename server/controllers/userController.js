const prisma = require('../config/db');

// GET /api/v1/users/:id
const getUserProfile = async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        const user = await prisma.user.findUnique({
            where: { id: userId },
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
                createdAt: true,
                techStacks: {
                    select: {
                        id: true,
                        techName: true,
                        proficiency: true,
                        isPrimary: true,
                    },
                },
            },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        res.json({ user });
    } catch (err) {
        console.error('Get user profile error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/users/:id
const updateProfile = async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        if (req.user.id !== userId && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'You can only update your own profile.' });
        }

        const user = await prisma.user.update({
            where: { id: userId },
            data: req.body,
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
            },
        });

        res.json({ message: 'Profile updated.', user });
    } catch (err) {
        console.error('Update profile error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /api/v1/users/:id/tech-stacks
const updateTechStacks = async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        if (req.user.id !== userId) {
            return res.status(403).json({ error: 'You can only update your own tech stacks.' });
        }

        // Replace all existing tech stacks with the new list
        await prisma.userTechStack.deleteMany({ where: { userId } });

        const techStacks = await Promise.all(
            req.body.techStacks.map((ts) =>
                prisma.userTechStack.create({
                    data: {
                        userId,
                        techName: ts.techName,
                        proficiency: ts.proficiency,
                        isPrimary: ts.isPrimary,
                    },
                })
            )
        );

        res.json({ message: 'Tech stacks updated.', techStacks });
    } catch (err) {
        console.error('Update tech stacks error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// POST /api/v1/users/:id/avatar
const uploadAvatar = async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        if (req.user.id !== userId) {
            return res.status(403).json({ error: 'You can only update your own avatar.' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No image file provided.' });
        }

        const avatarPath = `/uploads/${req.file.filename}`;

        await prisma.user.update({
            where: { id: userId },
            data: { profilePicture: avatarPath },
        });

        res.json({ message: 'Avatar uploaded.', avatarUrl: avatarPath });
    } catch (err) {
        console.error('Upload avatar error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = {
    getUserProfile,
    updateProfile,
    updateTechStacks,
    uploadAvatar,
};
