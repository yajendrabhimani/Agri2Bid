// src/pages/admin/AdminAuctionDetails.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    AlertCircle, ArrowLeft, Download, Gavel, MapPin, Search, TrendingUp, Trophy, Users,
} from "lucide-react";

import api from "@/api/axios";
import AdminLayout from "./AdminLayout";
import { BidChart } from "./AdminCharts";
import { Avatar, StatusBadge, formatDateTime, formatMoney, getPhotoUrl } from "./adminShared";

const Fact = ({ label, children }) => (
    <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
        <div className="mt-0.5 text-sm font-semibold capitalize text-gray-800">{children || "-"}</div>
    </div>
);

const StatTile = ({ icon: Icon, label, value, tone = "green" }) => (
    <div className="flex items-center gap-4 rounded-2xl border border-green-900/10 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        <span className={`rounded-xl p-2.5 ${tone === "amber" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-800"}`}>
            <Icon size={18} />
        </span>
        <div>
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <p className="text-2xl font-bold tabular-nums text-gray-900">{value}</p>
        </div>
    </div>
);

const TopBidders = ({ bids }) => {
    const rows = useMemo(() => {
        const map = new Map();
        bids.forEach((b) => {
            const id = String(b.buyer?._id ?? "deleted");
            const cur = map.get(id) ?? { id, name: b.buyer?.name ?? "Deleted user", count: 0, best: 0 };
            cur.count += 1;
            cur.best = Math.max(cur.best, b.amount);
            map.set(id, cur);
        });
        return [...map.values()].sort((a, b) => b.best - a.best).slice(0, 5);
    }, [bids]);

    const top = rows[0]?.best || 1;

    return (
        <section className="rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-green-900!">Top bidders</h2>
            <p className="mb-4 text-sm text-gray-500">Ranked by highest bid</p>

            {rows.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">No bidders yet.</p>
            ) : (
                <ul className="space-y-4">
                    {rows.map((r, i) => (
                        <li key={r.id}>
                            <div className="flex items-center justify-between gap-3">
                                <span className="flex min-w-0 items-center gap-2.5">
                                    <Avatar name={r.name} />
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-semibold text-gray-800">{r.name}</span>
                                        <span className="text-xs text-gray-500">{r.count} {r.count === 1 ? "bid" : "bids"}</span>
                                    </span>
                                </span>
                                <span className="text-sm font-bold text-green-800">{formatMoney(r.best)}</span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                                <div
                                    className={`h-full rounded-full ${i === 0 ? "bg-green-700" : "bg-green-600/45"}`}
                                    style={{ width: `${(r.best / top) * 100}%` }}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};

const AdminAuctionDetails = () => {
    const { auctionId } = useParams();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [photoIdx, setPhotoIdx] = useState(0);
    const [query, setQuery] = useState("");

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                setLoading(true);
                setError("");
                const response = await api.get(`/admin/auctions/${auctionId}`);
                if (!cancelled) setData(response.data);
            } catch (err) {
                if (!cancelled) setError(err.response?.data?.message || "Failed to load this auction.");
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [auctionId]);

    if (loading) {
        return (
            <AdminLayout>
                <div className="animate-pulse space-y-6">
                    <div className="h-10 w-1/3 rounded bg-white" />
                    <div className="h-72 rounded-2xl bg-white" />
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {[...Array(4)].map((_, i) => <div key={i} className="h-20 rounded-2xl bg-white" />)}
                    </div>
                    <div className="h-72 rounded-2xl bg-white" />
                </div>
            </AdminLayout>
        );
    }

    if (error || !data) {
        return (
            <AdminLayout>
                <div role="alert" className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={16} />
                    {error || "Auction not found."}
                </div>
                <Link to="/admin/auctions" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-green-800 hover:underline">
                    <ArrowLeft size={16} /> Back to all auctions
                </Link>
            </AdminLayout>
        );
    }

    const { auction, bids, summary } = data;
    const highest = summary.highestBid;
    const highestIdx = highest != null ? bids.findIndex((b) => b.amount === highest) : -1;
    const rise =
        highest != null && auction.startingPrice > 0
            ? Math.round(((highest - auction.startingPrice) / auction.startingPrice) * 100)
            : null;

    // keep the real bid number even when the table is filtered
    const q = query.trim().toLowerCase();
    const rows = bids
        .map((b, i) => ({ b, i }))
        .filter(({ b }) => !q || `${b.buyer?.name ?? ""} ${b.buyer?.email ?? ""}`.toLowerCase().includes(q));

    const exportCsv = () => {
        const safe = (value) => {
            let text = String(value ?? "");
            if (/^[=+\-@]/.test(text)) text = `'${text}`; // stops spreadsheet formula injection
            return `"${text.replace(/"/g, '""')}"`;
        };

        const lines = [
            ["Bid #", "Buyer", "Email", "Amount", "Placed at"],
            ...bids.map((b, i) => [bids.length - i, b.buyer?.name, b.buyer?.email, b.amount, new Date(b.createdAt).toISOString()]),
        ];

        const csv = lines.map((r) => r.map(safe).join(",")).join("\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `${auction.cropName}-bid-history.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <AdminLayout>
            <Link to="/admin/auctions" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-green-800 hover:underline">
                <ArrowLeft size={16} /> All auctions
            </Link>

            <div className="mb-6 flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold capitalize text-green-900!">{auction.cropName}</h1>
                <StatusBadge status={auction.status} />
            </div>

            {/* auction data */}
            <div className="mb-6 grid gap-6 lg:grid-cols-3">
                <section className="rounded-2xl border border-green-900/10 bg-white p-4 shadow-sm">
                    <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl bg-green-50">
                        {auction.photos?.[photoIdx] ? (
                            <img src={getPhotoUrl(auction.photos[photoIdx])} alt={auction.cropName} className="h-full w-full object-cover" />
                        ) : (
                            <Gavel className="text-green-800/30" size={44} />
                        )}
                    </div>

                    {auction.photos?.length > 1 && (
                        <div className="mt-3 flex gap-2 overflow-x-auto p-0.5">
                            {auction.photos.map((photo, i) => (
                                <button
                                    key={photo}
                                    onClick={() => setPhotoIdx(i)}
                                    aria-label={`Show photo ${i + 1}`}
                                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg transition ${i === photoIdx ? "ring-2 ring-green-700 ring-offset-2" : "opacity-60 hover:opacity-100"}`}
                                >
                                    <img src={getPhotoUrl(photo)} alt="" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm lg:col-span-2">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
                        <Fact label="Category">{auction.category}</Fact>
                        <Fact label="Variety">{auction.variety || auction.cropName}</Fact>
                        <Fact label="Quantity">{`${auction.quantity} ${auction.unit}`}</Fact>
                        <Fact label="Starting price">{formatMoney(auction.startingPrice)}</Fact>
                        <Fact label="Highest bid"><span className="text-green-800">{formatMoney(highest ?? auction.highestBid)}</span></Fact>
                        <Fact label="Location">
                            <span className="inline-flex items-center gap-1 normal-case">
                                <MapPin size={13} className="text-green-700" />
                                {auction.location || "-"}
                            </span>
                        </Fact>
                        <Fact label="Listed on">{formatDateTime(auction.createdAt)}</Fact>
                        <Fact label="Ends on">{formatDateTime(auction.auctionEndTime)}</Fact>
                        <Fact label="Farmer">
                            {auction.farmer ? (
                                <span className="flex items-center gap-2 normal-case">
                                    <Avatar name={auction.farmer.name} size="h-7 w-7" />
                                    <span>
                                        {auction.farmer.name}
                                        <span className="block text-xs font-normal text-gray-500">{auction.farmer.email}</span>
                                    </span>
                                </span>
                            ) : null}
                        </Fact>
                    </div>

                    <div className="mt-5 border-t border-gray-100 pt-4">
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Description</p>
                        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-gray-600">
                            {auction.description || "No description provided."}
                        </p>
                    </div>
                </section>
            </div>

            {/* bid summary */}
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatTile icon={Gavel} label="Total bids" value={summary.totalBids} />
                <StatTile icon={Users} label="Unique bidders" value={summary.uniqueBidders} />
                <StatTile icon={Trophy} label="Highest bid" value={formatMoney(highest)} tone="amber" />
                <StatTile icon={TrendingUp} label="Rise over start" value={rise == null ? "-" : `${rise > 0 ? "+" : ""}${rise}%`} />
            </div>

            <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-3">
                    <BidChart bids={bids} startingPrice={auction.startingPrice} />
                    <TopBidders bids={bids} />
                </div>

                {/* full bid history */}
                <section className="overflow-hidden rounded-2xl border border-green-900/10 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                        <div>
                            <h2 className="text-lg font-bold text-green-900!">Full bid history</h2>
                            <p className="text-sm text-gray-500">Newest bid first</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    aria-label="Filter by buyer"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Filter by buyer"
                                    className="w-48 rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
                                />
                            </div>
                            <button
                                onClick={exportCsv}
                                disabled={bids.length === 0}
                                className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-green-50 disabled:opacity-40"
                            >
                                <Download size={15} /> Export CSV
                            </button>
                        </div>
                    </div>

                    {bids.length === 0 ? (
                        <p className="border-t border-gray-100 p-10 text-center text-sm text-gray-500">
                            No bids were placed on this auction.
                        </p>
                    ) : rows.length === 0 ? (
                        <p className="border-t border-gray-100 p-10 text-center text-sm text-gray-500">
                            No bids match “{query}”.
                        </p>
                    ) : (
                        <div className="overflow-x-auto border-t border-gray-100">
                            <table className="w-full min-w-[640px] text-left text-sm">
                                <thead className="bg-green-50 text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Bid</th>
                                        <th className="px-4 py-3 font-semibold">Buyer</th>
                                        <th className="px-4 py-3 font-semibold">Amount</th>
                                        <th className="px-4 py-3 font-semibold">Increase</th>
                                        <th className="px-4 py-3 font-semibold">Placed at</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {rows.map(({ b, i }) => {
                                        const previous = bids[i + 1];
                                        const isTop = i === highestIdx;

                                        return (
                                            <tr key={b._id} className={`transition hover:bg-green-50/50 ${isTop ? "bg-green-50/70" : ""}`}>
                                                <td className={`px-4 py-3 font-semibold text-gray-500 ${isTop ? "shadow-[inset_3px_0_0_#15803d]" : ""}`}>
                                                    #{bids.length - i}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {b.buyer ? (
                                                        <div className="flex items-center gap-2.5">
                                                            <Avatar name={b.buyer.name} />
                                                            <div>
                                                                <p className="font-medium text-gray-800">{b.buyer.name}</p>
                                                                <p className="text-xs text-gray-500">{b.buyer.email}</p>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-400">Deleted user</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="font-bold text-green-800">{formatMoney(b.amount)}</span>
                                                    {isTop && (
                                                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-green-700 px-2 py-0.5 text-[11px] font-bold text-white">
                                                            <Trophy size={10} />
                                                            {auction.status === "closed" ? "Winner" : "Highest"}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {previous ? (
                                                        <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                                            +{formatMoney(b.amount - previous.amount)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs font-medium text-gray-400">Opening bid</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-gray-600">{formatDateTime(b.createdAt)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </AdminLayout>
    );
};

export default AdminAuctionDetails;