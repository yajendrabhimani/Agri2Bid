// src/pages/admin/AdminAuctions.jsx
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ChevronLeft, ChevronRight, Gavel, Search, X } from "lucide-react";

import api from "@/api/axios";
import AdminLayout from "./AdminLayout";
import { Avatar, StatusBadge, formatDateTime, formatMoney, getPhotoUrl, relativeTime } from "./adminShared";

const PAGE_SIZE = 10;

const STATUS_TABS = [
    { id: "all", label: "All" },
    { id: "ongoing", label: "Ongoing" },
    { id: "closed", label: "Closed" },
    { id: "deleted", label: "Deleted" },
];

const fieldClass =
    "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20";

const AdminAuctions = () => {
    const navigate = useNavigate();

    const [auctions, setAuctions] = useState([]);
    const [counts, setCounts] = useState(null);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState({ name: "", status: "all", sortBy: "newest" });

    const debounceTimer = useRef(null);

    const fetchAuctions = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/admin/auctions", {
                params: { ...filters, page, limit: PAGE_SIZE },
            });

            setAuctions(response.data.auctions || []);
            setCounts(response.data.counts);
            setPagination(response.data.pagination);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load auctions.");
        } finally {
            setLoading(false);
        }
    }, [filters, page]);

    // wait 400ms after the last change before calling the API
    useEffect(() => {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = setTimeout(fetchAuctions, 400);
        return () => clearTimeout(debounceTimer.current);
    }, [fetchAuctions]);

    const updateFilters = (patch) => {
        setFilters((prev) => ({ ...prev, ...patch }));
        setPage(1);
    };

    return (
        <AdminLayout>
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-green-900!">All Auctions</h1>
                <p className="mt-1 text-sm text-gray-600">
                    Every auction on the platform. Open one to see its full bid history.
                </p>
            </div>

            {/* status tabs */}
            <div role="tablist" className="mb-4 flex flex-wrap gap-2">
                {STATUS_TABS.map((tab) => {
                    const active = filters.status === tab.id;
                    return (
                        <button
                            key={tab.id}
                            role="tab"
                            aria-selected={active}
                            onClick={() => updateFilters({ status: tab.id })}
                            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${active
                                ? "border-green-800 bg-green-800 text-white"
                                : "border-green-900/10 bg-white text-gray-600 hover:bg-green-50"
                                }`}
                        >
                            {tab.label}
                            {counts && (
                                <span
                                    className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-white/20" : "bg-gray-100 text-gray-600"
                                        }`}
                                >
                                    {counts[tab.id]}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* search + sort */}
            <div className="mb-6 grid gap-3 rounded-2xl border border-green-900/10 bg-white p-3 shadow-sm md:grid-cols-[1fr_220px]">
                <div className="relative">
                    <Search
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        aria-label="Search crop"
                        value={filters.name}
                        onChange={(e) => updateFilters({ name: e.target.value })}
                        placeholder="Search crop, e.g. Wheat"
                        autoComplete="off"
                        className={`${fieldClass} pl-9 pr-9`}
                    />
                    {filters.name && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => updateFilters({ name: "" })}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                <select
                    aria-label="Sort by"
                    value={filters.sortBy}
                    onChange={(e) => updateFilters({ sortBy: e.target.value })}
                    className={fieldClass}
                >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="endingSoon">Ending soon</option>
                    <option value="highestBid">Highest bid</option>
                </select>
            </div>

            {error && (
                <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={16} />
                    {error}
                </div>
            )}

            {/* table */}
            <div className="overflow-hidden rounded-2xl border border-green-900/10 bg-white shadow-sm">
                <div className={`h-0.5 bg-green-600 transition-opacity ${loading ? "animate-pulse opacity-100" : "opacity-0"}`} />
                <div className={`overflow-x-auto transition-opacity ${loading && auctions.length ? "opacity-60" : ""}`}>
                    <table className="w-full min-w-[920px] text-left text-sm">
                        <thead className="bg-green-50 text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                                <th className="px-4 py-3 font-semibold">Crop</th>
                                <th className="px-4 py-3 font-semibold">Farmer</th>
                                <th className="px-4 py-3 font-semibold">Starting</th>
                                <th className="px-4 py-3 font-semibold">Highest bid</th>
                                <th className="px-4 py-3 text-center font-semibold">Bids</th>
                                <th className="px-4 py-3 font-semibold">Ends</th>
                                <th className="px-4 py-3 font-semibold">Status</th>
                                <th className="px-4 py-3" />
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {loading && auctions.length === 0 &&
                                [...Array(5)].map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td colSpan={8} className="px-4 py-5">
                                            <div className="h-5 rounded bg-gray-100" />
                                        </td>
                                    </tr>
                                ))}

                            {auctions.map((a) => (
                                <tr
                                    key={a._id}
                                    onClick={() => navigate(`/admin/auctions/${a._id}`)}
                                    className="cursor-pointer transition hover:bg-green-50/60 hover:shadow-[inset_3px_0_0_#15803d]"
                                >
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            {a.photos?.[0] ? (
                                                <img
                                                    src={getPhotoUrl(a.photos[0])}
                                                    alt=""
                                                    loading="lazy"
                                                    className="h-10 w-10 rounded-lg object-cover"
                                                />
                                            ) : (
                                                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
                                                    <Gavel size={16} />
                                                </span>
                                            )}
                                            <div>
                                                <p className="font-semibold capitalize text-gray-900">{a.cropName}</p>
                                                <p className="text-xs capitalize text-gray-500">{a.category || "-"}</p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        {a.farmer ? (
                                            <div className="flex items-center gap-2.5">
                                                <Avatar name={a.farmer.name} />
                                                <div>
                                                    <p className="font-medium text-gray-800">{a.farmer.name}</p>
                                                    <p className="text-xs text-gray-500">{a.farmer.email}</p>
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-gray-400">-</span>
                                        )}
                                    </td>

                                    <td className="px-4 py-3 text-gray-700">{formatMoney(a.startingPrice)}</td>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-green-800">{formatMoney(a.highestBid)}</p>
                                        {a.highestBid != null && a.startingPrice > 0 && (
                                            <p className="text-xs font-medium text-green-600">
                                                +{Math.round(((a.highestBid - a.startingPrice) / a.startingPrice) * 100)}% over start
                                            </p>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`inline-flex min-w-8 justify-center rounded-full px-2.5 py-1 text-xs font-bold ${a.bidCount > 0 ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-400"}`}>
                                            {a.bidCount}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="text-xs text-gray-700">{formatDateTime(a.auctionEndTime)}</p>
                                        <p className={`text-xs font-semibold ${a.status === "ongoing" && new Date(a.auctionEndTime) - Date.now() < 864e5 ? "text-red-600" : "text-gray-400"}`}>
                                            {relativeTime(a.auctionEndTime)}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                                    <td className="px-4 py-3 text-right">
                                        <Link
                                            to={`/admin/auctions/${a._id}`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="whitespace-nowrap text-sm font-semibold text-green-800 hover:underline"
                                        >
                                            View bids →
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {!loading && auctions.length === 0 && (
                    <div className="p-12 text-center">
                        <Gavel className="mx-auto mb-3 text-green-700" size={34} />
                        <p className="font-semibold text-gray-800">No auctions found</p>
                        <p className="mt-1 text-sm text-gray-500">Try a different search or status.</p>
                    </div>
                )}

                {/* pagination */}
                <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
                    <span>
                        Showing {pagination.total === 0 ? 0 : (pagination.page - 1) * PAGE_SIZE + 1}
                        {"–"}{Math.min(pagination.page * PAGE_SIZE, pagination.total)} of {pagination.total} auctions
                        <span className="hidden sm:inline"> · Page {pagination.page} of {pagination.totalPages}</span>
                    </span>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setPage((p) => Math.max(p - 1, 1))}
                            disabled={page <= 1}
                            aria-label="Previous page"
                            className="rounded-lg border border-gray-200 p-2 transition hover:bg-green-50 disabled:opacity-40"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            onClick={() => setPage((p) => Math.min(p + 1, pagination.totalPages))}
                            disabled={page >= pagination.totalPages}
                            aria-label="Next page"
                            className="rounded-lg border border-gray-200 p-2 transition hover:bg-green-50 disabled:opacity-40"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
};

export default AdminAuctions;