import * as z from 'zod'

export const userLoginZodSchema = z.object({
    name: z.string().min(3, "name must be of 3 character"),
    email: z.string(),
    password: z.string(),
    role: z.enum(["farmer, buyer"], {
        message: "Role must be farmer or buyer",
    }),
});

