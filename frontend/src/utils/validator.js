// utils/validators.js   (backend)
// The identical file is copied to the frontend as src/utils/validation.js,
// so the browser and the server always apply exactly the same rules.

/* ------------------------------ EMAIL ------------------------------ */

// local part up to 64 chars, domain labels, TLD of 2-24 letters
const EMAIL_RE =
    /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

// common typos of popular providers -> what the person probably meant
const DOMAIN_TYPOS = {
    "gm.com": "gmail.com", "gmial.com": "gmail.com", "gmai.com": "gmail.com",
    "gmal.com": "gmail.com", "gamil.com": "gmail.com", "gmail.co": "gmail.com",
    "gmail.cm": "gmail.com", "gmail.con": "gmail.com", "gnail.com": "gmail.com",
    "gmaill.com": "gmail.com", "gmil.com": "gmail.com", "gail.com": "gmail.com",
    "gmeil.com": "gmail.com", "gma.com": "gmail.com",
    "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yhoo.com": "yahoo.com",
    "yahoo.con": "yahoo.com",
    "hotmial.com": "hotmail.com", "hotmal.com": "hotmail.com", "hotmail.con": "hotmail.com",
    "outlok.com": "outlook.com", "outllok.com": "outlook.com", "outlook.con": "outlook.com",
    "rediffmail.con": "rediffmail.com", "icloud.con": "icloud.com",
};

const BAD_TLDS = new Set(["con", "cmo", "ocm", "vom", "xom", "cim", "coom", "comm", "cpm"]);
const RESERVED_TLDS = new Set(["test", "example", "invalid", "localhost", "local"]);
const PLACEHOLDER_DOMAINS = new Set([
    "example.com", "example.org", "example.net", "test.com", "domain.com",
    "email.com", "sample.com", "yourdomain.com", "abc.com", "xyz.com",
]);
const DISPOSABLE_DOMAINS = new Set([
    "mailinator.com", "10minutemail.com", "tempmail.com", "temp-mail.org",
    "guerrillamail.com", "yopmail.com", "trashmail.com", "sharklasers.com",
    "getnada.com", "dispostable.com", "maildrop.cc", "throwawaymail.com",
    "fakeinbox.com", "mintemail.com", "tempmailo.com", "emailondeck.com",
]);

// Basic shape check only (used on LOGIN, so older accounts can still sign in)
export const isEmailFormatValid = (value) => {
    const email = String(value ?? "").trim().toLowerCase();
    return email.length <= 254 && !email.includes("..") && EMAIL_RE.test(email);
};

// Strict check (used on REGISTER). Returns an error message, or null if fine.
export const validateEmail = (value) => {
    const email = String(value ?? "").trim().toLowerCase();

    if (!email) return "Email is required.";
    if (!isEmailFormatValid(email)) return "Enter a valid email address, like name@example.com.";

    const [local, domain] = email.split("@");
    const tld = domain.split(".").pop();

    if (DOMAIN_TYPOS[domain]) {
        return `Did you mean ${local}@${DOMAIN_TYPOS[domain]}? "${domain}" looks like a typo.`;
    }
    if (BAD_TLDS.has(tld)) return 'Check the ending of your email. Did you mean ".com"?';
    if (RESERVED_TLDS.has(tld) || PLACEHOLDER_DOMAINS.has(domain)) {
        return "Please use your real email address.";
    }
    if (DISPOSABLE_DOMAINS.has(domain)) {
        return "Temporary email addresses are not allowed. Please use a permanent one.";
    }

    // Gmail usernames are always 6-30 letters/numbers/dots, so "ex@gmail.com" cannot exist
    if (domain === "gmail.com" || domain === "googlemail.com") {
        const name = local.split("+")[0];
        const length = name.replace(/\./g, "").length;
        if (!/^[a-z0-9.]+$/.test(name) || length < 6 || length > 30) {
            return "This doesn't look like a real Gmail address. Gmail names have 6 to 30 letters or numbers.";
        }
    }

    return null;
};

/* ----------------------------- PASSWORD ----------------------------- */

const RULES = [
    { test: (p) => p.length >= 8, hint: "at least 8 characters" },
    { test: (p) => /[a-z]/.test(p), hint: "a lowercase letter" },
    { test: (p) => /[A-Z]/.test(p), hint: "an uppercase letter" },
    { test: (p) => /[0-9]/.test(p), hint: "a number" },
    { test: (p) => /[^A-Za-z0-9]/.test(p), hint: "a symbol like @ or !" },
];

// very common passwords (matched even with numbers, symbols or "leet" spelling added)
const COMMON_WORDS = new Set([
    "password", "passwd", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbn",
    "admin", "administrator", "welcome", "letmein", "iloveyou", "india", "bharat",
    "krishna", "ganesh", "cricket", "football", "monkey", "dragon", "master",
    "login", "secret", "changeme", "sunshine", "princess", "superman", "batman",
    "shriram", "sairam", "jaishreeram", "agribid", "agri", "farmer", "buyer",
]);

// the forms a common word can hide in:  Password@123 -> "password",  P@ssw0rd! -> "password"
const commonForms = (p) => {
    const lower = p.toLowerCase();
    const withoutTail = lower.replace(/[^a-z]+$/, ""); // drop trailing digits/symbols
    const unleet = (x) =>
        x.replace(/@/g, "a").replace(/\$/g, "s").replace(/0/g, "o")
            .replace(/3/g, "e").replace(/1/g, "i").replace(/[^a-z]/g, "");
    return [unleet(withoutTail), lower.replace(/[^a-z]/g, "")];
};

const joinList = (items) =>
    items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

// `person` = { name, email } so the password can't just be their own name
export const validatePassword = (password, person = {}) => {
    const p = String(password ?? "");

    if (!p) return "Password is required.";
    if (/\s/.test(p)) return "Password can't contain spaces.";
    if (p.length > 64) return "Password must be 64 characters or fewer.";

    const missing = RULES.filter((r) => !r.test(p)).map((r) => r.hint);
    if (missing.length) return `Password is too weak. Add ${joinList(missing)}.`;

    if (commonForms(p).some((form) => COMMON_WORDS.has(form))) {
        return "That password is too common. Choose something harder to guess.";
    }
    if (/(.)\1{3,}/.test(p)) return "Avoid repeating the same character many times.";
    if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf|zxcv)/i.test(p)) {
        return "Avoid easy sequences like 1234 or abcd.";
    }

    const lower = p.toLowerCase();
    const personal = [String(person.email ?? "").split("@")[0], ...String(person.name ?? "").split(/\s+/)]
        .map((s) => s.toLowerCase().replace(/[^a-z0-9]/g, ""))
        .filter((s) => s.length >= 4);
    if (personal.some((s) => lower.includes(s))) {
        return "Password shouldn't contain your name or email.";
    }

    return null;
};

/* ------------------------------ NAME / ROLE ------------------------------ */

export const validateName = (value) => {
    const name = String(value ?? "").trim();
    if (!name) return "Name is required.";
    if (name.length < 2) return "Name must be at least 2 characters.";
    if (name.length > 60) return "Name must be 60 characters or fewer.";
    if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u.test(name)) {
        return "Name can only contain letters, spaces, dots, hyphens and apostrophes.";
    }
    return null;
};

// "admin" is deliberately NOT here: nobody can register themselves as admin
export const REGISTER_ROLES = ["farmer", "buyer"];

export const validateRole = (value) =>
    REGISTER_ROLES.includes(String(value ?? "").trim().toLowerCase())
        ? null
        : "Please choose Farmer or Buyer.";