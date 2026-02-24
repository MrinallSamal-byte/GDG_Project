const prisma = require('../config/db');
const { generateAccessToken, generateRefreshToken } = require('../utils/tokenService');

// E6: OAuth Login (Google, GitHub)
// In production, use passport.js or direct OAuth2 flows
// These controllers handle the callback after OAuth provider redirects back

// POST /api/v1/auth/oauth/google
exports.googleAuth = async (req, res, next) => {
    try {
        const { token } = req.body; // Google ID token from client

        // In production, verify with Google:
        // const { OAuth2Client } = require('google-auth-library');
        // const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
        // const ticket = await client.verifyIdToken({ idToken: token, audience: process.env.GOOGLE_CLIENT_ID });
        // const payload = ticket.getPayload();

        // Mock payload for now
        const payload = {
            sub: req.body.oauthId || 'google-mock-id',
            email: req.body.email,
            name: req.body.name,
            picture: req.body.picture,
        };

        if (!payload.email) {
            return res.status(400).json({ error: 'Email is required from Google.' });
        }

        // Find or create user
        let user = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: payload.email },
                    { oauthProvider: 'google', oauthId: payload.sub },
                ],
            },
        });

        if (!user) {
            user = await prisma.user.create({
                data: {
                    fullName: payload.name || payload.email.split('@')[0],
                    email: payload.email,
                    passwordHash: 'oauth-no-password',
                    oauthProvider: 'google',
                    oauthId: payload.sub,
                    profilePicture: payload.picture,
                    emailVerified: true,
                },
            });
        } else if (!user.oauthProvider) {
            // Link OAuth to existing account
            await prisma.user.update({
                where: { id: user.id },
                data: { oauthProvider: 'google', oauthId: payload.sub, emailVerified: true },
            });
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        res.json({
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                profilePicture: user.profilePicture,
            },
            accessToken,
            refreshToken,
        });
    } catch (err) {
        next(err);
    }
};

// POST /api/v1/auth/oauth/github
exports.githubAuth = async (req, res, next) => {
    try {
        const { code } = req.body; // GitHub authorization code

        // In production, exchange code for access token:
        // const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        //   body: JSON.stringify({ client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET, code }),
        // });
        // const { access_token } = await tokenRes.json();
        // const userRes = await fetch('https://api.github.com/user', { headers: { Authorization: `token ${access_token}` } });
        // const ghUser = await userRes.json();

        // Mock GitHub user
        const ghUser = {
            id: req.body.oauthId || 'github-mock-id',
            email: req.body.email,
            name: req.body.name,
            login: req.body.login || 'github-user',
            avatar_url: req.body.avatar_url,
            html_url: req.body.html_url,
        };

        if (!ghUser.email) {
            return res.status(400).json({ error: 'Email is required. Make your email public on GitHub.' });
        }

        let user = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: ghUser.email },
                    { oauthProvider: 'github', oauthId: String(ghUser.id) },
                ],
            },
        });

        if (!user) {
            user = await prisma.user.create({
                data: {
                    fullName: ghUser.name || ghUser.login,
                    email: ghUser.email,
                    passwordHash: 'oauth-no-password',
                    oauthProvider: 'github',
                    oauthId: String(ghUser.id),
                    profilePicture: ghUser.avatar_url,
                    githubUrl: ghUser.html_url,
                    emailVerified: true,
                },
            });
        } else if (!user.oauthProvider) {
            await prisma.user.update({
                where: { id: user.id },
                data: {
                    oauthProvider: 'github',
                    oauthId: String(ghUser.id),
                    emailVerified: true,
                    githubUrl: ghUser.html_url || undefined,
                },
            });
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        res.json({
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                profilePicture: user.profilePicture,
            },
            accessToken,
            refreshToken,
        });
    } catch (err) {
        next(err);
    }
};
