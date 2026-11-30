// src/pages/admin/adminShared.jsx
import api from "@/api/axios";

export const formatDateTime = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export const formatMoney = (amount) =>
    amount == null ? "-" : `₹${Number(amount).toLocaleString("en-IN")}`;

// 1,200 -> 1.2k   ·   150,000 -> 1.5L   ·   12,000,000 -> 1.2Cr  (for chart axes)
export const formatShort = (n) => {
    const trim = (x) => String(Number(x.toFixed(1)));
    if (n >= 1e7) return `${trim(n / 1e7)}Cr`;
    if (n >= 1e5) return `${trim(n / 1e5)}L`;
    if (n >= 1e3) return `${trim(n / 1e3)}k`;
    return String(n);
};

// "in 3h" / "2d ago"
export const relativeTime = (value, now = Date.now()) => {
    const diff = new Date(value).getTime() - now;
    if (!Number.isFinite(diff)) return "";

    const minutes = Math.floor(Math.abs(diff) / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const text = days > 0 ? `${days}d` : hours > 0 ? `${hours}h` : `${Math.max(minutes, 1)}m`;

    return diff > 0 ? `in ${text}` : `${text} ago`;
};

export const getPhotoUrl = (photoPath) => {
    const baseURL = api.defaults.baseURL || window.location.origin;
    return new URL(photoPath, baseURL).href;
};

/* ---------- status badge (ongoing has a soft live pulse) ---------- */
const STATUS_STYLES = {
    ongoing: { pill: "bg-green-100 text-green-800", dot: "bg-green-600" },
    closed: { pill: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
    deleted: { pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

export const StatusBadge = ({ status }) => {
    const style = STATUS_STYLES[status] ?? STATUS_STYLES.closed;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${style.pill}`}
        >
            <span className="relative flex h-2 w-2">
                {status === "ongoing" && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-60 motion-reduce:hidden" />
                )}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${style.dot}`} />
            </span>
            {status}
        </span>
    );
};

/* ---------- initials avatar ---------- */
const AVATAR_COLORS = [
    "bg-green-100 text-green-800",
    "bg-amber-100 text-amber-800",
    "bg-emerald-100 text-emerald-800",
    "bg-lime-100 text-lime-800",
    "bg-teal-100 text-teal-800",
    "bg-stone-200 text-stone-700",
];

export const Avatar = ({ name = "?", size = "h-8 w-8" }) => {
    const initials =
        name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
    const hash = [...name].reduce((h, c) => h + c.charCodeAt(0), 0);

    return (
        <span
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center rounded-full text-xs font-bold ${size} ${AVATAR_COLORS[hash % AVATAR_COLORS.length]}`}
        >
            {initials}
        </span>
    );
};