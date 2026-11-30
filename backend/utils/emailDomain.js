// utils/emailDomain.js
import { promises as dns } from "node:dns";

const withTimeout = (promise, ms) => {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(Object.assign(new Error("DNS timeout"), { code: "ETIMEOUT" })), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

const NO_SUCH_DOMAIN = new Set(["ENOTFOUND", "ENODATA"]);

// If our DNS is broken, EVERY domain looks like it doesn't exist. Before rejecting
// someone, make sure DNS can still look up a domain we know is real.
const dnsIsWorking = async () => {
    try {
        const records = await withTimeout(dns.resolveMx("gmail.com"), 3000);
        return records.length > 0;
    } catch {
        return false;
    }
};

// true  -> the domain can receive mail (or we couldn't tell, e.g. DNS is down)
// false -> the domain does not exist / has no mail server
export const emailDomainCanReceiveMail = async (email) => {
    const domain = String(email).split("@")[1];
    if (!domain) return false;

    try {
        const records = await withTimeout(dns.resolveMx(domain), 3000);
        // a "null MX" (single "." record) means "this domain accepts no mail"
        return records.some((r) => r.exchange && r.exchange !== ".");
    } catch (error) {
        if (!NO_SUCH_DOMAIN.has(error.code)) return true; // DNS trouble: don't block a real person

        // no MX record: mail servers fall back to the domain's A record
        try {
            const addresses = await withTimeout(dns.resolve4(domain), 3000);
            return addresses.length > 0;
        } catch (fallbackError) {
            if (!NO_SUCH_DOMAIN.has(fallbackError.code)) return true;
            return !(await dnsIsWorking()); // domain missing only counts if DNS itself is healthy
        }
    }
};