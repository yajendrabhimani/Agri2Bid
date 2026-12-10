// src/pages/admin/AdminDashboard.jsx
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertCircle,
    ArrowRight,
    CalendarDays,
    Gavel,
    RefreshCw,
    ShoppingCart,
    Sprout,
} from "lucide-react";

import api from "@/api/axios";
import { useAuth } from "@/context/AuthContext";
import AdminLayout from "./AdminLayout";
import { Donut, Sparkline, WeeklyTrend } from "./AdminCharts";
import BackButton from "@/components/backButton/BackButton";

// Change this if your admin router is mounted on a different path
const STATS_URL = "/admin/dashboard/stats";
const REFRESH_MS = 60000; // auto-refresh every 60 seconds

// counts a number up smoothly (skipped when the user prefers reduced motion)
const useCountUp = (target, duration = 900) => {
    const [value, setValue] = useState(0);
    const prev = useRef(0);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            prev.current = target;
            setValue(target);
            return;
        }

        const from = prev.current;
        const start = performance.now();
        let raf;

        const tick = (t) => {
            const p = Math.min((t - start) / duration, 1);
            setValue(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
            if (p < 1) raf = requestAnimationFrame(tick);
            else prev.current = target;
        };

        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);

    return value;
};

const TONES = {
    green: "bg-green-100 text-green-800",
    amber: "bg-amber-100 text-amber-700",
    slate: "bg-slate-100 text-slate-600",
};

const StatCard = ({ icon: Icon, label, value, hint, tone = "green", spark }) => {
    const shown = useCountUp(value);

    return (
        <div className="group rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">{label}</p>
                <span className={`rounded-xl p-2 transition group-hover:scale-110 ${TONES[tone]}`}>
                    <Icon size={18} />
                </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
                <p className="text-4xl font-bold tabular-nums text-gray-900">
                    {shown.toLocaleString("en-IN")}
                </p>
                {spark}
            </div>

            <p className="mt-1 text-xs text-gray-500">{hint}</p>
        </div>
    );
};

const Card = ({ title, subtitle, children, className = "" }) => (
    <section className={`rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm ${className}`}>
        <h2 className="text-lg font-bold text-green-900!">{title}</h2>
        <p className="mb-4 text-sm text-gray-500">{subtitle}</p>
        {children}
    </section>
);

const Skeleton = () => (
    <div className="animate-pulse space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-32 rounded-2xl bg-white" />)}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-96 rounded-2xl bg-white lg:col-span-2" />
            <div className="h-96 rounded-2xl bg-white" />
        </div>
    </div>
);

const AdminDashboard = () => {
    const { user } = useAuth();

    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [updatedAt, setUpdatedAt] = useState(null);

    const loadStats = useCallback(async () => {
        try {
            setRefreshing(true);
            setError("");
            const response = await api.get(STATS_URL);
            setStats(response.data.dashboard);
            setUpdatedAt(new Date());
        } catch (err) {
            setError(err.response?.data?.message || "Could not load dashboard data.");
        } finally {
            setRefreshing(false);
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadStats();
        const id = setInterval(loadStats, REFRESH_MS);
        return () => clearInterval(id);
    }, [loadStats]);

    const now = new Date();
    const todayName = now.toLocaleDateString("en-US", { weekday: "long", timeZone: "Asia/Kolkata" });
    const todayLabel = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

    const trends = stats?.weeklyAuctionTrends ?? [];
    const todayIdx = Math.max(0, trends.findIndex((d) => d.day === todayName));
    const weekTotal = trends.reduce((s, d) => s + d.total, 0);
    const firstName = "Admin";
    const status = stats?.auctionStatus; // optional (see backend note)

    const headerActions = (
        <>
            {updatedAt && (
                <span className="hidden text-xs text-gray-500 sm:block">
                    Updated {updatedAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </span>
            )}
            <button
                type="button"
                onClick={loadStats}
                disabled={refreshing}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-green-50 disabled:opacity-60"
            >
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                Refresh
            </button>
        </>
    );

    return (
        <AdminLayout actions={headerActions}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold text-green-900!">Welcome back, {firstName}</h1>
                    <p className="mt-1 text-sm text-gray-600">Here is how Agri2Bid is doing right now.</p>
                </div>
                <span className="rounded-full border border-green-900/10 bg-white px-4 py-1.5 text-sm font-medium text-gray-600 shadow-sm">
                    {todayLabel}
                </span>
            </div>

            {error && (
                <div role="alert" className="mb-6 flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    <span className="flex items-center gap-2"><AlertCircle size={16} />{error}</span>
                    <button onClick={loadStats} className="font-semibold underline">Try again</button>
                </div>
            )}

            {loading ? (
                <Skeleton />
            ) : stats ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard icon={Gavel} label="Total auctions" value={stats.totalAuctions} hint="All auctions on the platform" />
                        <StatCard icon={Sprout} label="Registered farmers" value={stats.registeredFarmers} hint="Sellers listing crops" />
                        <StatCard icon={ShoppingCart} label="Registered buyers" value={stats.registeredBuyers} hint="Buyers placing bids" tone="amber" />
                        <StatCard
                            icon={CalendarDays}
                            label="Created this week"
                            value={weekTotal}
                            hint="New auctions since Monday"
                            tone="slate"
                            spark={<Sparkline values={trends.slice(0, todayIdx + 1).map((d) => d.total)} className="h-8 w-24 text-slate-500" />}
                        />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-3">
                        <WeeklyTrend data={trends} todayName={todayName} />

                        <div className="flex flex-col gap-6">
                            <Card title="Community" subtitle="Farmers and buyers" className="flex-1">
                                <Donut
                                    compact
                                    centerLabel="total users"
                                    segments={[
                                        { label: "Farmers", value: stats.registeredFarmers, color: "#15803d" },
                                        { label: "Buyers", value: stats.registeredBuyers, color: "#f59e0b" },
                                    ]}
                                />
                            </Card>

                            {status && (
                                <Card title="Auction status" subtitle="Live now vs finished" className="flex-1">
                                    <Donut
                                        compact
                                        centerLabel="auctions"
                                        segments={[
                                            { label: "Ongoing", value: status.ongoing, color: "#15803d" },
                                            { label: "Closed", value: status.closed, color: "#94a3b8" },
                                        ]}
                                    />
                                </Card>
                            )}
                        </div>
                    </div>

                    <Link
                        to="/admin/auctions"
                        className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-green-800 px-6 py-5 text-white shadow-sm transition hover:bg-green-900"
                    >
                        <div>
                            <p className="text-lg font-bold">Review every auction</p>
                            <p className="mt-0.5 text-sm text-green-100">
                                Open any auction to see its details, the farmer behind it, and the complete bid history.
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-green-900 transition-all group-hover:gap-3">
                            Open auctions <ArrowRight size={16} />
                        </span>
                    </Link>
                </div>
            ) : (
                <div className="rounded-2xl border border-dashed border-green-900/20 bg-white p-12 text-center text-sm text-gray-500">
                    No data to show yet.
                </div>
            )}
        </AdminLayout>
    );
};

export default AdminDashboard;