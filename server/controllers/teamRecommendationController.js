const prisma = require('../config/db');

// E15: AI-Powered Team Recommendations (ML-based team matching)
// Uses a scoring algorithm based on tech stack overlap + complementarity + proficiency

// GET /api/v1/events/:eventId/team-recommendations
exports.getRecommendations = async (req, res, next) => {
    try {
        const eventId = parseInt(req.params.eventId);
        const userId = req.user.id;

        // Get current user's tech stacks
        const userTechStacks = await prisma.userTechStack.findMany({
            where: { userId },
        });
        const userTechNames = new Set(userTechStacks.map((t) => t.techName.toLowerCase()));

        // Proficiency scores
        const proficiencyScore = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };

        // Get open teams for this event
        const teams = await prisma.team.findMany({
            where: { eventId, isOpen: true },
            include: {
                leader: {
                    select: { id: true, fullName: true },
                },
                members: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                fullName: true,
                                techStacks: true,
                            },
                        },
                    },
                },
                _count: { select: { members: true } },
            },
        });

        // Score each team
        const scoredTeams = teams
            .filter((t) => t._count.members < t.maxMembers) // Only teams with open spots
            .filter((t) => !t.members.some((m) => m.userId === userId)) // Not already in team
            .map((team) => {
                // Gather team's tech stacks
                const teamTechs = new Map();
                team.members.forEach((m) => {
                    m.user.techStacks.forEach((ts) => {
                        const key = ts.techName.toLowerCase();
                        const existing = teamTechs.get(key) || 0;
                        teamTechs.set(key, Math.max(existing, proficiencyScore[ts.proficiency] || 1));
                    });
                });

                // Calculate complementarity score (how much the user adds to the team)
                let complementarityScore = 0;
                let overlapScore = 0;

                userTechStacks.forEach((ts) => {
                    const techKey = ts.techName.toLowerCase();
                    const userProf = proficiencyScore[ts.proficiency] || 1;

                    if (teamTechs.has(techKey)) {
                        // Overlap — moderate positive (shared language helps collaboration)
                        overlapScore += 1;
                    } else {
                        // Complementary — high positive (user brings new skills)
                        complementarityScore += userProf * 1.5;
                    }
                });

                // Bonus for team diversity (more different techs = better)
                const diversityBonus = teamTechs.size * 0.5;

                // Penalty for near-full teams (encourages joining smaller teams)
                const spotsLeft = team.maxMembers - team._count.members;
                const spotBonus = Math.min(spotsLeft, 3) * 0.3;

                const totalScore = complementarityScore + overlapScore * 0.5 + diversityBonus + spotBonus;

                return {
                    team: {
                        id: team.id,
                        teamName: team.teamName,
                        leader: team.leader,
                        memberCount: team._count.members,
                        maxMembers: team.maxMembers,
                        members: team.members.map((m) => ({
                            name: m.user.fullName,
                            techStacks: m.user.techStacks.map((ts) => ts.techName),
                        })),
                    },
                    matchScore: Math.round(totalScore * 10) / 10,
                    reasons: buildReasons(userTechStacks, teamTechs, complementarityScore, overlapScore),
                };
            })
            .sort((a, b) => b.matchScore - a.matchScore);

        // Also recommend individual participants looking for a team
        const lookingForTeam = await prisma.registration.findMany({
            where: {
                eventId,
                lookingForTeam: true,
                userId: { not: userId },
                status: 'confirmed',
            },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        collegeName: true,
                        profilePicture: true,
                        techStacks: true,
                    },
                },
            },
        });

        // Score individual recommendations
        const scoredUsers = lookingForTeam.map((reg) => {
            let score = 0;
            const theirTechs = reg.user.techStacks.map((ts) => ts.techName.toLowerCase());

            // Complementary skills are good
            theirTechs.forEach((t) => {
                if (!userTechNames.has(t)) score += 2;
                else score += 0.5;
            });

            return {
                user: {
                    id: reg.user.id,
                    fullName: reg.user.fullName,
                    collegeName: reg.user.collegeName,
                    profilePicture: reg.user.profilePicture,
                    techStacks: reg.user.techStacks,
                    preferredRole: reg.preferredRole,
                },
                matchScore: Math.round(score * 10) / 10,
            };
        }).sort((a, b) => b.matchScore - a.matchScore);

        res.json({
            teamRecommendations: scoredTeams.slice(0, 10),
            userRecommendations: scoredUsers.slice(0, 10),
        });
    } catch (err) {
        next(err);
    }
};

function buildReasons(userTechs, teamTechs, complementarity, overlap) {
    const reasons = [];
    if (complementarity > 3) reasons.push('You bring unique skills the team needs');
    if (overlap > 2) reasons.push('Shared tech stack for smooth collaboration');
    if (complementarity > 0 && overlap > 0) reasons.push('Good balance of shared and new skills');

    const missingInTeam = userTechs
        .filter((ts) => !teamTechs.has(ts.techName.toLowerCase()))
        .map((ts) => ts.techName);
    if (missingInTeam.length > 0) {
        reasons.push(`You can add: ${missingInTeam.slice(0, 3).join(', ')}`);
    }

    return reasons;
}
