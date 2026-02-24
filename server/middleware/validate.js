// Middleware factory that validates request body against a Zod schema
const validate = (schema) => {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            const errors = result.error.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            }));

            return res.status(400).json({
                error: 'Validation failed',
                details: errors,
            });
        }

        // Replace body with parsed/transformed data
        req.body = result.data;
        next();
    };
};

// Validate query parameters
const validateQuery = (schema) => {
    return (req, res, next) => {
        const result = schema.safeParse(req.query);

        if (!result.success) {
            const errors = result.error.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            }));

            return res.status(400).json({
                error: 'Invalid query parameters',
                details: errors,
            });
        }

        req.query = result.data;
        next();
    };
};

// Validate route parameters
const validateParams = (schema) => {
    return (req, res, next) => {
        const result = schema.safeParse(req.params);

        if (!result.success) {
            const errors = result.error.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            }));

            return res.status(400).json({
                error: 'Invalid parameters',
                details: errors,
            });
        }

        req.params = result.data;
        next();
    };
};

module.exports = { validate, validateQuery, validateParams };
