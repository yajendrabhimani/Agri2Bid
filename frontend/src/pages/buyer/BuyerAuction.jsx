import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    FaHome,
    FaSeedling,
    FaGavel,
    FaSignOutAlt,
    FaUserCircle,
    FaBars,
    FaTimes,
    FaPlus,
    FaSyncAlt,
} from "react-icons/fa";

import api from "@/api/axios";
import { useAuth } from "@/context/AuthContext";
import logo from '@/assets/logo-white.png'

// Format currency
const money = (value) => {
    if (value === null || value === undefined || value === "") return "—";
    return `₹${Number(value).toLocaleString("en-IN")}`;
};

// Format big amounts like the farmer dashboard (Lakh / Crore)
const formatIncome = (value) => {
    const n = Number(value || 0);
    if (n >= 10000000) return `₹ ${(n / 10000000).toFixed(2)} Crore`;
    if (n >= 100000) return `₹ ${(n / 100000).toFixed(2)} Lakh`;
    return `₹ ${n.toLocaleString("en-IN")}`;
};

const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sept", "Oct", "Nov", "Dec",
];

// Format date
const formatDate = (date) => {
    if (!date) return "—";
    const d = new Date(date);
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

// Check whether the buyer won the auction
const isBuyerWinner = (auction, buyerId) => {
    const winnerId =
        typeof auction.winner === "object"
            ? auction.winner?._id
            : auction.winner;

    return (
        auction.status === "sold" &&
        winnerId &&
        String(winnerId) === String(buyerId)
    );
};

// Determine the buyer's result
const getAuctionResult = (auction, buyerId) => {
    if (auction.status === "sold") {
        return isBuyerWinner(auction, buyerId) ? "Won" : "Lost";
    }
    return "Ended";
};

// Badge colors (same palette as farmer dashboard)
const badgeStyles = {
    "Highest Bid": "bg-[#b9f6c8] text-[#1b5e20] rounded-full",
    Won: "bg-[#b9f6c8] text-[#2e7d32] rounded-full",
    Outbid: "bg-[#f5a9a9] text-[#8a1c1c] rounded-[15px]",
    Lost: "bg-[#f5a9a9] text-[#8a1c1c] rounded-full",
    Ended: "bg-gray-200 text-gray-700 rounded-full",
};

const BuyerDashboard = () => {
    const navigate = useNavigate();

    const [stats, setStats] = useState({
        totalBids: 0,
        activeBids: 0,
        wonAuctions: 0,
        totalWonAmount: 0,
    });

    const [auctions, setAuctions] = useState([]);
    const [activeTab, setActiveTab] = useState("active");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { logout } = useAuth()

    // Get logged-in buyer
    const [buyerId] = useState(() => {
        try {
            const user = JSON.parse(localStorage.getItem("user") || "{}");
            return user.id || user._id || "";
        } catch {
            return "";
        }
    });

    // Fetch dashboard data
    const fetchDashboard = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const statsPromise = api.get("/buyer/dashboard/stats");

            const auctionsPromise =
                activeTab === "active"
                    ? api.get("/buyer/auction-details", {
                        params: { page: 1, limit: 50, status: "active" },
                    })
                    : Promise.all([
                        api.get("/buyer/auction-details", {
                            params: { page: 1, limit: 50, status: "completed" },
                        }),
                        api.get("/buyer/auction-details", {
                            params: { page: 1, limit: 50, status: "sold" },
                        }),
                    ]);

            const [statsResponse, auctionsResponse] = await Promise.all([
                statsPromise,
                auctionsPromise,
            ]);

            // Statistics
            const dashboard = statsResponse.data.dashboard || {};

            setStats({
                totalBids: dashboard.totalBids ?? 0,
                activeBids: dashboard.activeBids ?? 0,
                wonAuctions: dashboard.wonAuctions ?? 0,
                totalWonAmount: dashboard.totalWonAmount ?? 0,
            });

            // Auction list
            let auctionList = [];

            if (activeTab === "active") {
                auctionList = auctionsResponse.data.auctions || [];
            } else {
                const [completedResponse, soldResponse] = auctionsResponse;

                const combined = [
                    ...(completedResponse.data.auctions || []),
                    ...(soldResponse.data.auctions || []),
                ];

                // Remove duplicates
                auctionList = [
                    ...new Map(
                        combined.map((auction) => [String(auction._id), auction])
                    ).values(),
                ];
            }

            setAuctions(auctionList);
        } catch (err) {
            console.error("Buyer dashboard error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load dashboard data. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, [activeTab]);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    const handleLogout = () => {
        logout()
        navigate("/");
    };

    const statsCards = [
        { title: "Total Bids", value: stats.totalBids },
        { title: "Active Bids", value: stats.activeBids },
        { title: "Won Auctions", value: stats.wonAuctions },
        { title: "Total Won Amount", value: formatIncome(stats.totalWonAmount) },
    ];

    const tableHeaders = [
        "Crop",
        "Quantity",
        "Farmer",
        "My Latest Bid",
        activeTab === "active" ? "Current Highest" : "Winning Price",
        activeTab === "active" ? "Bid Status" : "Result",
        activeTab === "active" ? "Ends On" : "Ended On",
        "Action",
    ];

    const navLink =
        "flex items-center gap-3 px-7 py-3 text-[15px] leading-[22px] font-semibold text-white transition hover:bg-white/10";

    const tabClass = (tab) =>
        `rounded-md px-4 py-1.5 text-[13px] font-medium transition ${activeTab === tab
            ? "bg-[#2c5f41] text-white"
            : "bg-[#eeeceb] text-[#333] hover:bg-gray-300"
        }`;

    return (
        <div className="flex min-h-screen bg-[#f4f4f4] font-['Baloo_Bhai_2']">

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-54 bg-[#2c5f41] pt-5 text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                <div className="relative text-center">
                    <img
                        src={logo}
                        alt="Agri2Bid Logo"
                        className="w-26 h-26 mx-auto object-contain"
                    />

                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="absolute right-4 top-2 lg:hidden"
                    >
                        <FaTimes size={20} />
                    </button>
                </div>

                <nav className="mt-14 flex flex-col">
                    <Link to="/" className={navLink}>
                        <FaHome size={18} />
                        Home
                    </Link>


                    <Link to="/auctions" className={navLink}>
                        <FaSeedling size={18} />
                        Explore Auctions
                    </Link>

                    {/* <a
                        href="#my-bids"
                        onClick={() => setSidebarOpen(false)}
                        className={navLink}
                    >
                        <FaGavel size={17} />
                        My Bids
                    </a> */}

                    <button
                        onClick={handleLogout}
                        className={`${navLink} w-full text-left`}
                    >
                        <FaSignOutAlt size={18} />
                        logout
                    </button>
                </nav>
            </aside>

            {/* Main */}
            <main className="min-w-0 flex-1 px-3 pt-3 pb-6">

                {/* Header */}
                <header className="mb-8 flex items-start justify-between border-b border-gray-300 pb-14">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="p-2 text-[#2c5f41] lg:invisible"
                    >
                        <FaBars size={22} />
                    </button>

                    <h2 className="text-center text-2xl font-bold text-[#222]! sm:text-[26px]">
                        Buyer Dashboard 🛒
                    </h2>

                    <button onClick={() => navigate("/")} title="Profile">
                        <FaUserCircle size={36} className="text-[#2c5f41]" />
                    </button>
                </header>

                {/* Stats */}
                <section className="mb-20 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {statsCards.map((item) => (
                        <div
                            key={item.title}
                            className="flex h-[137px] flex-col items-center justify-center rounded-xl bg-white shadow-md"
                        >
                            <h3 className="text-2xl font-bold text-[#2c5f41]">
                                {item.value}
                            </h3>
                            <p className="mt-4 text-sm font-semibold text-[#222]">
                                {item.title}
                            </p>
                        </div>
                    ))}
                </section>

                {/* My Bids */}
                <section
                    id="my-bids"
                    className="bg-white px-[10px] pb-3 pt-[10px] shadow-sm"
                >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-[#222]">My Bids</h3>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={fetchDashboard}
                                disabled={loading}
                                className="inline-flex items-center gap-1 rounded-md bg-[#eeeceb] px-3 py-1.5 text-[13px] font-medium text-[#333] transition hover:bg-gray-300 disabled:opacity-50"
                            >
                                <FaSyncAlt
                                    size={11}
                                    className={loading ? "animate-spin" : ""}
                                />
                                Refresh
                            </button>

                            <Link
                                to="/auctions"
                                className="inline-flex items-center gap-1 rounded-md bg-[#2c5f41] px-3 py-1.5 text-[13px] font-medium text-white transition hover:bg-green-900"
                            >
                                <FaPlus size={11} />
                                Explore Auctions
                            </Link>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="mb-3 flex items-center gap-2">
                        <button
                            onClick={() => setActiveTab("active")}
                            className={tabClass("active")}
                        >
                            Active Bids
                        </button>

                        <button
                            onClick={() => setActiveTab("closed")}
                            className={tabClass("closed")}
                        >
                            Closed Bids
                        </button>
                    </div>

                    {/* Loading */}
                    {loading && (
                        <div className="p-12 text-center text-[#2c5f41]">
                            Loading your bids...
                        </div>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <div className="p-10 text-center">
                            <p className="text-sm text-red-600">{error}</p>
                            <button
                                onClick={fetchDashboard}
                                className="mt-4 rounded-md bg-[#2c5f41] px-5 py-2 text-sm text-white hover:bg-green-900"
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {/* Empty state */}
                    {!loading && !error && auctions.length === 0 && (
                        <div className="p-12 text-center">
                            <h4 className="font-bold text-gray-800">
                                {activeTab === "active"
                                    ? "No active bids yet"
                                    : "No closed auctions yet"}
                            </h4>

                            <p className="mt-1 text-sm text-gray-500">
                                {activeTab === "active"
                                    ? "Explore available auctions and place your first bid."
                                    : "Your completed auction participation will appear here."}
                            </p>

                            {activeTab === "active" && (
                                <Link
                                    to="/auctions"
                                    className="mt-5 inline-flex rounded-md bg-[#2c5f41] px-5 py-2 text-sm font-semibold text-white hover:bg-green-900"
                                >
                                    Explore Auctions
                                </Link>
                            )}
                        </div>
                    )}

                    {/* Table */}
                    {!loading && !error && auctions.length > 0 && (
                        <div className="overflow-x-auto overflow-y-hidden">
                            <table className="w-full border-b-2 border-[#2c5f41] text-[13px]">
                                <thead className="bg-[#2c5f41] text-white">
                                    <tr>
                                        {tableHeaders.map((h) => (
                                            <th
                                                key={h}
                                                className="h-[47px] px-4 text-center font-bold"
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>

                                <tbody>
                                    {auctions.map((auction, index) => {
                                        const currentBid = auction.currentBid;
                                        const myLatestBid = auction.myLatestBid;

                                        const isWinning =
                                            myLatestBid != null &&
                                            currentBid != null &&
                                            Number(myLatestBid) === Number(currentBid);

                                        const result = getAuctionResult(auction, buyerId);

                                        const badge =
                                            activeTab === "active"
                                                ? isWinning
                                                    ? "Highest Bid"
                                                    : "Outbid"
                                                : result;

                                        return (
                                            <tr
                                                key={auction._id}
                                                className={`h-[52px] text-center text-[#333] ${index % 2 === 0 ? "bg-[#eeeceb]" : "bg-white"
                                                    }`}
                                            >
                                                <td className="px-4 capitalize">
                                                    {auction.cropName}
                                                </td>

                                                <td className="px-4">
                                                    {auction.quantity} {auction.unit}
                                                </td>

                                                <td className="px-4">
                                                    {auction.farmer?.name || "Unknown Farmer"}
                                                </td>

                                                <td className="px-4">{money(myLatestBid)}</td>

                                                <td className="px-4">
                                                    {activeTab === "active"
                                                        ? money(currentBid)
                                                        : money(auction.winningBid)}
                                                </td>

                                                <td className="px-4">
                                                    <span
                                                        className={`inline-block rounded px-2 py-1 text-[13px] ${badgeStyles[badge]}`}
                                                    >
                                                        {badge}
                                                    </span>
                                                </td>

                                                <td className="px-4">
                                                    {formatDate(auction.auctionEndTime)}
                                                </td>

                                                <td className="px-4">
                                                    <Link
                                                        to={`/auction/${auction._id}`}
                                                        className="inline-block rounded bg-[#b9f6c8] px-3 py-1 text-[13px] text-black hover:bg-green-300"
                                                    >
                                                        View
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            {/* Footer */}
                            <p className="mt-3 text-xs text-gray-500">
                                Showing {auctions.length} auction
                                {auctions.length !== 1 ? "s" : ""}
                            </p>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default BuyerDashboard;