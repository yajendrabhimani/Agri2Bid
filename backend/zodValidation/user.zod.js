// zodValidation/user.zod.js
// (keep any other schemas you already have in this file)
import { z } from "zod";
import {
    isEmailFormatValid,
    validateEmail,
    validateName,
    validatePassword,
    validateRole,
} from "../../frontend/src/utils/validator.js";

// anything that isn't a string becomes "" so the rule below reports "... is required"
const text = (schema) => z.preprocess((v) => (typeof v === "string" ? v : ""), schema);

const check = (fn) => (value, ctx) => {
    const message = fn(value);
    if (message) ctx.addIssue({ code: "custom", message });
};

export const userRegisterZodSchema = z
    .object({
        name: text(z.string().trim().superRefine(check(validateName))),
        email: text(z.string().trim().toLowerCase().superRefine(check(validateEmail))),
        password: text(z.string().superRefine(check((p) => validatePassword(p)))),
        role: text(z.string().trim().toLowerCase().superRefine(check(validateRole))),
    })
    // runs once the fields above are valid: password must not contain name/email
    .superRefine((data, ctx) => {
        const message = validatePassword(data.password, { name: data.name, email: data.email });
        if (message) ctx.addIssue({ code: "custom", path: ["password"], message });
    });

export const userLoginZodSchema = z.object({
    email: text(
        z.string().trim().toLowerCase().superRefine((v, ctx) => {
            if (!v) ctx.addIssue({ code: "custom", message: "Email is required." });
            else if (!isEmailFormatValid(v)) ctx.addIssue({ code: "custom", message: "Enter a valid email address." });
        })
    ),
    password: text(
        z.string().superRefine((v, ctx) => {
            if (!v) ctx.addIssue({ code: "custom", message: "Password is required." });
            else if (v.length > 128) ctx.addIssue({ code: "custom", message: "Password is too long." });
        })
    ),
});