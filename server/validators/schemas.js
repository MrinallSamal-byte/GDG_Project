const { z } = require('zod');

const registerSchema = z.object({
    fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().email('Invalid email address'),
    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number')
        .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    phone: z.string().max(15).optional(),
    collegeName: z.string().max(200).optional(),
    branch: z.string().max(100).optional(),
    yearOfStudy: z.number().int().min(1).max(5).optional(),
});

const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
    email: z.string().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
    token: z.string().min(1, 'Reset token is required'),
    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number'),
});

const updateProfileSchema = z.object({
    fullName: z.string().min(2).max(100).optional(),
    phone: z.string().max(15).optional(),
    collegeName: z.string().max(200).optional(),
    branch: z.string().max(100).optional(),
    yearOfStudy: z.number().int().min(1).max(5).optional(),
    bio: z.string().max(1000).optional(),
    githubUrl: z.string().url().optional().or(z.literal('')),
    linkedinUrl: z.string().url().optional().or(z.literal('')),
    portfolioUrl: z.string().url().optional().or(z.literal('')),
});

const techStackSchema = z.object({
    techStacks: z.array(
        z.object({
            techName: z.string().min(1).max(50),
            proficiency: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
            isPrimary: z.boolean(),
        })
    ),
});

const createEventSchema = z.object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(200),
    description: z.string().optional(),
    category: z.enum([
        'hackathon', 'workshop', 'quiz', 'coding_contest', 'design',
        'ideathon', 'paper_presentation', 'case_study', 'cultural', 'sports', 'other',
    ]),
    bannerImage: z.string().optional(),
    mode: z.enum(['online', 'offline', 'hybrid']),
    venue: z.string().max(300).optional(),
    platformLink: z.string().url().optional().or(z.literal('')),
    registrationStart: z.string().datetime().optional(),
    registrationEnd: z.string().datetime().optional(),
    eventStart: z.string().datetime().optional(),
    eventEnd: z.string().datetime().optional(),
    submissionDeadline: z.string().datetime().optional().nullable(),
    participationType: z.enum(['individual', 'team', 'both']),
    minTeamSize: z.number().int().min(2).optional().nullable(),
    maxTeamSize: z.number().int().min(2).optional().nullable(),
    allowTeamCreation: z.boolean().optional(),
    allowJoinRequests: z.boolean().optional(),
    eligibility: z.string().optional(),
    prizePoolTotal: z.number().min(0).optional(),
    hasParticipationCert: z.boolean().optional(),
    hasMeritCert: z.boolean().optional(),
    maxParticipants: z.number().int().min(1).optional().nullable(),
    registrationFee: z.number().min(0).optional(),
    contactEmail: z.string().email().optional().or(z.literal('')),
    contactPhone: z.string().max(15).optional(),
    rules: z.string().optional(),
});

const registrationSchema = z.object({
    registrationType: z.enum(['individual', 'team']),
    teamId: z.number().int().optional().nullable(),
    teamName: z.string().min(2).max(100).optional(),
    maxMembers: z.number().int().min(2).optional(),
    isOpen: z.boolean().optional(),
    lookingForTeam: z.boolean().optional(),
    preferredRole: z.string().max(50).optional(),
    techStacks: z
        .array(
            z.object({
                techName: z.string().min(1).max(50),
                isPrimary: z.boolean(),
            })
        )
        .optional(),
    customResponses: z
        .array(
            z.object({
                fieldId: z.number().int(),
                responseValue: z.string().optional(),
                fileUrl: z.string().optional(),
            })
        )
        .optional(),
});

const createTeamSchema = z.object({
    teamName: z.string().min(2, 'Team name must be at least 2 characters').max(100),
    maxMembers: z.number().int().min(2),
    isOpen: z.boolean().optional(),
});

const joinRequestSchema = z.object({
    message: z.string().max(500).optional(),
});

const messageSchema = z.object({
    content: z.string().min(1, 'Message cannot be empty').max(2000),
});

const formFieldSchema = z.object({
    fieldLabel: z.string().min(1).max(200),
    fieldType: z.enum(['text', 'textarea', 'number', 'dropdown', 'multi_select', 'radio', 'file', 'date', 'url']),
    fieldOptions: z.any().optional(),
    isRequired: z.boolean().optional(),
    displayOrder: z.number().int().optional(),
    placeholder: z.string().max(200).optional(),
});

const announcementSchema = z.object({
    title: z.string().min(1).max(200),
    content: z.string().min(1),
});

module.exports = {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    updateProfileSchema,
    techStackSchema,
    createEventSchema,
    registrationSchema,
    createTeamSchema,
    joinRequestSchema,
    messageSchema,
    formFieldSchema,
    announcementSchema,
};
