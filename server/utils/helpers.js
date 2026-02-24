const crypto = require('crypto');

// Generate a unique, human-readable registration ID
// Format: EVT-2026-XXXXX (where X is alphanumeric)
const generateRegistrationId = () => {
    const year = new Date().getFullYear();
    const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
    return `EVT-${year}-${randomPart}`;
};

// Paginate results from a query
const paginate = (page = 1, limit = 12) => {
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    return { skip, take: limitNum, page: pageNum, limit: limitNum };
};

// Build pagination metadata for API responses
const buildPaginationMeta = (total, page, limit) => {
    const totalPages = Math.ceil(total / limit);

    return {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
    };
};

// Sanitize HTML to prevent XSS (basic — you'd use a library like DOMPurify in production)
const sanitizeHtml = (dirty) => {
    if (!dirty) return '';
    return dirty
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/on\w+="[^"]*"/gi, '')
        .replace(/on\w+='[^']*'/gi, '');
};

// Format a date to a readable string
const formatDate = (date) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

// Calculate the time remaining until a deadline
const getTimeRemaining = (deadline) => {
    const total = new Date(deadline) - new Date();

    if (total <= 0) return { expired: true, days: 0, hours: 0, minutes: 0 };

    const days = Math.floor(total / (1000 * 60 * 60 * 24));
    const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((total / (1000 * 60)) % 60);

    return { expired: false, days, hours, minutes };
};

module.exports = {
    generateRegistrationId,
    paginate,
    buildPaginationMeta,
    sanitizeHtml,
    formatDate,
    getTimeRemaining,
};
