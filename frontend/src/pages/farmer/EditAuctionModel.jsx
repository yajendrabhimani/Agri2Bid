// src/pages/farmer/EditAuctionModal.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { FaTimes } from "react-icons/fa";
import api from "../../api/axios";

// ⚠️ make these match the options on your Create Auction form
const CATEGORIES = ["grains", "vegetable", "fruits", "Pulses", "Other"];
const UNITS = ["kg", "quintal", "ton"];

const FIELDS = [
    "cropName", "category", "variety", "quantity", "unit",
    "startingPrice", "location", "harvestDate", "auctionEndTime", "description",
];

const LABELS = {
    cropName: "Crop name", category: "Category", quantity: "Quantity", unit: "Unit",
    startingPrice: "Starting price", location: "Location",
    harvestDate: "Harvest date", auctionEndTime: "Auction end time", description: "Description",
};

/* ---------- date helpers (inputs want LOCAL time, the API stores UTC) ---------- */
const pad = (n) => String(n).padStart(2, "0");

const toDateInput = (value) => {
    const d = new Date(value);
    if (!value || Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const toDateTimeLocal = (value) => {
    const d = new Date(value);
    if (!value || Number.isNaN(d.getTime())) return "";
    return `${toDateInput(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// auction object from the API  ->  plain strings for the form inputs
const toForm = (a = {}) => ({
    cropName: a.cropName ?? "",
    category: a.category ?? "",
    variety: a.variety ?? "",
    quantity: a.quantity != null ? String(a.quantity) : "",
    unit: a.unit ?? "",
    startingPrice: a.startingPrice != null ? String(a.startingPrice) : "",
    location: a.location ?? "",
    harvestDate: toDateInput(a.harvestDate),
    auctionEndTime: toDateTimeLocal(a.auctionEndTime),
    description: a.description ?? "",
});

// same checks as the server, applied only to the fields the farmer changed
const checkField = (field, value) => {
    const text = String(value).trim();

    switch (field) {
        case "cropName":
            return text.length < 2 || text.length > 60 ? "Crop name must be 2 to 60 characters." : "";
        case "category":
        case "unit":
        case "location":
            return text ? "" : `${LABELS[field]} is required.`;
        case "quantity":
        case "startingPrice":
            return Number(text) > 0 ? "" : `${LABELS[field]} must be greater than 0.`;
        case "auctionEndTime": {
            const d = new Date(text);
            if (!text || Number.isNaN(d.getTime())) return "Choose a valid end time.";
            return d.getTime() <= Date.now() ? "End time must be in the future." : "";
        }
        case "harvestDate":
            return !text || !Number.isNaN(new Date(text).getTime()) ? "" : "Choose a valid date.";
        case "description":
            return text.length > 1000 ? "Description must be 1000 characters or fewer." : "";
        default:
            return "";
    }
};

// form strings -> what the API expects
const toPayloadValue = (field, value) => {
    if (field === "quantity" || field === "startingPrice") return Number(value);
    if (field === "auctionEndTime") return new Date(value).toISOString();
    if (typeof value === "string") return value.trim();
    return value;
};

const input =
    "w-full rounded-md border bg-white px-3 py-2 text-sm text-[#222] outline-none transition focus:ring-2 focus:ring-[#2c5f41]/20";

// defined OUTSIDE the modal so React keeps the same input mounted while typing
const Field = ({ name, label, error, children, className = "" }) => (
    <div className={className}>
        <label htmlFor={`edit-${name}`} className="mb-1 block text-xs font-semibold text-gray-600">
            {label}
        </label>
        {children}
        {error && (
            <p role="alert" className="mt-1 text-[11px] text-red-600">{error}</p>
        )}
    </div>
);

export default function EditAuctionModal({ auction, onClose, onSaved }) {
    const [original, setOriginal] = useState(() => toForm(auction));
    const [form, setForm] = useState(() => toForm(auction));
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const firstField = useRef(null);

    // load the complete, latest data of this auction (the table row may not have everything)
    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const response = await api.get(`/auction/farmer/view/${auction._id}`);
                const full = response.data.auction ?? response.data.data;

                if (!cancelled && full) {
                    const next = toForm({ ...auction, ...full });
                    setOriginal(next);
                    setForm(next);
                }
            } catch {
                // keep the data we already have from the table
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [auction]);

    useEffect(() => {
        if (!loading) firstField.current?.focus();
    }, [loading]);

    const changedFields = useMemo(
        () => FIELDS.filter((f) => String(form[f]).trim() !== String(original[f]).trim()),
        [form, original]
    );
    const dirty = changedFields.length > 0;

    const requestClose = () => {
        if (saving) return;
        if (dirty && !window.confirm("Discard your changes?")) return;
        onClose();
    };

    // Esc closes, and the page behind stops scrolling while the popup is open
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && requestClose();
        document.addEventListener("keydown", onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = previous;
        };
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setServerError("");
        setErrors((prev) => (prev[name] ? { ...prev, [name]: "" } : prev));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setServerError("");

        const found = {};
        changedFields.forEach((f) => {
            const message = checkField(f, form[f]);
            if (message) found[f] = message;
        });
        setErrors(found);

        const firstBad = FIELDS.find((f) => found[f]);
        if (firstBad) {
            document.getElementById(`edit-${firstBad}`)?.focus();
            return;
        }

        // send only what changed
        const payload = {};
        changedFields.forEach((f) => { payload[f] = toPayloadValue(f, form[f]); });

        try {
            setSaving(true);
            const response = await api.put(`/auction/farmer/edit/${auction._id}`, payload);
            onSaved(response.data.message || "Auction updated successfully");
        } catch (err) {
            // e.g. "Auction cannot be edited after bidding has started"
            setServerError(
                err.response?.data?.message || "Unable to update the auction. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const cls = (field) =>
        `${input} ${errors[field] ? "border-red-500 focus:border-red-600" : "border-gray-300 hover:border-[#2c5f41] focus:border-[#2c5f41]"}`;

    const selectOptions = (list, current) =>
        [...new Set([current, ...list].filter(Boolean))];

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3"
            onMouseDown={(e) => e.target === e.currentTarget && requestClose()}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-auction-title"
                className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            >
                {/* header */}
                <div className="flex items-center justify-between bg-[#2c5f41] px-5 py-3 text-white">
                    <div>
                        <h2 id="edit-auction-title" className="text-lg font-bold text-white!">
                            Edit Auction
                        </h2>
                        <p className="text-xs text-white/80">
                            Changes are allowed only until the first bid is placed.
                        </p>
                    </div>
                    <button type="button" onClick={requestClose} aria-label="Close" className="rounded p-2 hover:bg-white/10">
                        <FaTimes size={16} />
                    </button>
                </div>

                {/* form */}
                <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col custom-scrollbar">
                    <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
                        {loading && (
                            <p className="text-xs text-gray-500 sm:col-span-2">Loading latest details...</p>
                        )}

                        <Field name="cropName" error={errors.cropName} label="Crop name">
                            <input
                                ref={firstField}
                                id="edit-cropName" name="cropName" type="text" maxLength={60}
                                value={form.cropName} onChange={handleChange} className={cls("cropName")}
                            />
                        </Field>

                        <Field name="category" error={errors.category} label="Category">
                            <select id="edit-category" name="category" value={form.category} onChange={handleChange} className={cls("category")}>
                                <option value="">Select category</option>
                                {selectOptions(CATEGORIES, form.category).map((c) => (
                                    <option key={c} value={c} className="capitalize">{c}</option>
                                ))}
                            </select>
                        </Field>

                        <Field name="variety" error={errors.variety} label="Variety (optional)">
                            <input id="edit-variety" name="variety" type="text" value={form.variety} onChange={handleChange} className={cls("variety")} />
                        </Field>

                        <div className="grid grid-cols-[1fr_110px] gap-3">
                            <Field name="quantity" error={errors.quantity} label="Quantity">
                                <input
                                    id="edit-quantity" name="quantity" type="number" min="0" step="any"
                                    value={form.quantity} onChange={handleChange} className={cls("quantity")}
                                />
                            </Field>
                            <Field name="unit" error={errors.unit} label="Unit">
                                <select id="edit-unit" name="unit" value={form.unit} onChange={handleChange} className={cls("unit")}>
                                    <option value="">Unit</option>
                                    {selectOptions(UNITS, form.unit).map((u) => (
                                        <option key={u} value={u}>{u}</option>
                                    ))}
                                </select>
                            </Field>
                        </div>

                        <Field name="startingPrice" error={errors.startingPrice} label="Starting price (₹)">
                            <input
                                id="edit-startingPrice" name="startingPrice" type="number" min="0" step="any"
                                value={form.startingPrice} onChange={handleChange} className={cls("startingPrice")}
                            />
                        </Field>

                        <Field name="location" error={errors.location} label="Location">
                            <input id="edit-location" name="location" type="text" value={form.location} onChange={handleChange} className={cls("location")} />
                        </Field>

                        <Field name="harvestDate" error={errors.harvestDate} label="Harvest date (optional)">
                            <input id="edit-harvestDate" name="harvestDate" type="date" value={form.harvestDate} onChange={handleChange} className={cls("harvestDate")} />
                        </Field>

                        <Field name="auctionEndTime" error={errors.auctionEndTime} label="Auction end time">
                            <input
                                id="edit-auctionEndTime" name="auctionEndTime" type="datetime-local"
                                min={toDateTimeLocal(new Date())}
                                value={form.auctionEndTime} onChange={handleChange} className={cls("auctionEndTime")}
                            />
                        </Field>

                        <Field name="description" error={errors.description} label="Description" className="sm:col-span-2">
                            <textarea
                                id="edit-description" name="description" rows={4} maxLength={1000}
                                value={form.description} onChange={handleChange} className={`${cls("description")} resize-y`}
                            />
                            <p className="mt-1 text-right text-[11px] text-gray-400">{form.description.length}/1000</p>
                        </Field>
                    </div>

                    {/* footer */}
                    <div className="border-t border-gray-200 bg-gray-50 px-5 py-3">
                        {serverError && (
                            <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                                {serverError}
                            </p>
                        )}

                        <div className="flex items-center justify-between gap-3">
                            <p className="text-xs text-gray-500">
                                {dirty
                                    ? `${changedFields.length} ${changedFields.length === 1 ? "change" : "changes"} to save`
                                    : "No changes yet"}
                            </p>

                            <div className="flex gap-2">
                                <button
                                    type="button" onClick={requestClose} disabled={saving}
                                    className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-60"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit" disabled={!dirty || saving || loading}
                                    className="rounded-md bg-[#2c5f41] px-5 py-2 text-sm font-semibold text-white transition hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving ? "Saving..." : "Save changes"}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}