// middleware/validate.js
// validate(schema): rejects bad input with 400 and a message per field,
// otherwise replaces req.body with the cleaned data (trimmed, lower-cased email, etc.)
export const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
        const errors = {};
        for (const issue of result.error.issues) {
            const field = issue.path[0] ?? "form";
            if (!errors[field]) errors[field] = issue.message; // first problem per field
        }

        return res.status(400).json({
            success: false,
            message: Object.values(errors)[0],
            errors,
        });
    }

    req.body = result.data;
    next();
};