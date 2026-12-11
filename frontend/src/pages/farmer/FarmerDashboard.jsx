import logo from '@/assets/logo-white.png'
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    FaHome,
    FaSeedling,
    FaPlus,
    FaHistory,
    FaSignOutAlt,
    FaUserCircle,
    FaBars,
    FaTimes,
} from "react-icons/fa";
import api from "../../api/axios";
import EditAuctionModal from "./EditAuctionModel";
import { useAuth } from "../../context/AuthContext";

const money = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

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

const formatDate = (date) => {
    if (!date) return "Not available";
    const d = new Date(date);
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const getAuctionStatus = (auction) => {
    const status = auction.status?.toLowerCase();

    if (["completed", "closed", "ended", "sold"].includes(status)) {
        return "Closed";
    }

    if (["cancelled", "canceled"].includes(status)) {
        return "Cancelled";
    }

    if (status === "active") {
        return new Date(auction.auctionEndTime).getTime() > Date.now()
            ? "Active"
            : "Closed";
    }

    return "Closed";
};

const statusStyles = {
    Active: "bg-[#b9f6c8] text-[#2e7d32] rounded-full",
    Closed: "bg-[#f5a9a9] text-[#8a1c1c] rounded-full",
    Cancelled: "bg-gray-200 text-gray-700 rounded-full",
};


const FarmerDashboard = () => {
    const navigate = useNavigate();

    const [auctions, setAuctions] = useState([]);
    const [stats, setStats] = useState({
        activeAuctions: 0,
        completedAuctions: 0,
        totalIncome: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const { logout } = useAuth();
    const [editingAuction, setEditingAuction] = useState(null);
    const [notice, setNotice] = useState("");

    const [activeTab, setActiveTab] = useState("active");

    useEffect(() => {
        if (!notice) return;
        const id = setTimeout(() => setNotice(""), 4000);
        return () => clearTimeout(id);
    }, [notice]);


    const fetchDashboard = async ({ silent = false } = {}) => {
        try {
            if (!silent) setLoading(true);
            setError("");
            const [statsResponse, auctionsResponse] = await Promise.all([
                api.get("/auction/farmer/dashboard/stats"),

                api.get("/auction/farmer/dashboard/auction-details", {
                    params: {
                        page: 1,
                        limit: 50,
                    },
                }),
            ]);

            // Get dashboard statistics
            const dashboard = statsResponse.data.dashboard || {};

            console.log("dashboard", dashboard)
            setStats({
                activeAuctions: dashboard.activeAuctions ?? 0,
                completedAuctions: dashboard.completedAuctions ?? 0,
                totalIncome: dashboard.totalIncome ?? 0,
            });

            // Get farmer's auctions
            setAuctions(auctionsResponse.data.auctions || []);

        } catch (error) {
            console.error("Farmer dashboard error:", error);

            setError(
                error.response?.data?.message ||
                "Unable to load dashboard data. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("user");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        navigate("/login");
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this auction?")) return;

        try {
            // change this endpoint to match your backend
            await api.delete(`/auction/farmer/delete/${id}`)
            fetchDashboard();
        } catch (err) {
            alert(err.response?.data?.message || "Unable to delete auction.");
        }
    };

    const filteredAuctions = auctions.filter((auction) => {
        const status = getAuctionStatus(auction);
        return activeTab === "active"
            ? status === "Active"
            : status !== "Active"; // Closed + Cancelled
    });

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


    const tabClass = (tab) =>
        `rounded-md px-4 py-1.5 text-[13px] font-medium transition ${activeTab === tab
            ? "bg-[#2c5f41] text-white"
            : "bg-[#eeeceb] text-[#333] hover:bg-gray-300"
        }`;

    const statsCards = [
        { title: "Active Auction", value: stats.activeAuctions },
        { title: "Completed Auction", value: stats.completedAuctions },
        { title: "Total Income", value: formatIncome(stats.totalIncome) },
    ];

    const navLink =
        "flex items-center gap-3 px-7 py-3 text-[15px] leading-[22px] font-semibold text-white transition hover:bg-white/10";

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

                    <Link to="/farmer/create-auction" className={navLink}>
                        <FaSeedling size={18} />
                        Add Auction
                    </Link>

                    {/* <a
                        href="#my-auctions"
                        onClick={() => setSidebarOpen(false)}
                        className={navLink}
                    >
                        <FaPlus size={16} />
                        My Auction
                    </a> */}
{/* 
                    <Link to="/farmer/history" className={navLink}>
                        <FaHistory size={17} />
                        History
                    </Link> */}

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
                        Farmer Dashboard 🧑‍🌾
                    </h2>

                    <button onClick={() => navigate("/")} title="Profile">
                        <FaUserCircle size={36} className="text-[#2c5f41]" />
                    </button>
                </header>

                {/* Stats */}
                <section className="mb-20 grid grid-cols-1 gap-5 md:grid-cols-3">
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

                {/* Auctions */}
                <section id="my-auctions" className="bg-white px-[10px] pb-3 pt-[10px] shadow-sm">

                    <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-lg font-bold text-[#222]">My Auctions</h3>

                        <Link
                            to="/farmer/create-auction"
                            className="inline-flex items-center gap-1 rounded-md bg-[#2c5f41] px-3 py-1.5 text-[13px] font-medium text-white transition hover:bg-green-900"
                        >
                            <FaPlus size={11} />
                            Add Auction
                        </Link>


                    </div>
                    <div className="mb-3 flex items-center gap-2">
                        <button
                            onClick={() => setActiveTab("active")}
                            className={tabClass("active")}
                        >
                            Active Auctions
                        </button>

                        <button
                            onClick={() => setActiveTab("closed")}
                            className={tabClass("closed")}
                        >
                            Closed Auctions
                        </button>
                    </div>

                    {notice && (
                        <div role="status" className="mb-3 rounded-md bg-[#b9f6c8] px-3 py-2 text-sm text-[#1f5130]">
                            {notice}
                        </div>
                    )}
                    {loading && (
                        <div className="p-12 text-center text-[#2c5f41]">
                            Loading your auctions...
                        </div>
                    )}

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

                    {!loading && !error && auctions.length === 0 && (
                        <div className="p-12 text-center">
                            <h4 className="font-bold text-gray-800">No auctions yet</h4>
                            <p className="mt-1 text-sm text-gray-500">
                                Start selling your crops by creating your first auction.
                            </p>
                            <Link
                                to="/farmer/create-auction"
                                className="mt-5 inline-flex rounded-md bg-[#2c5f41] px-5 py-2 text-sm font-semibold text-white hover:bg-green-900"
                            >
                                Create Auction
                            </Link>
                        </div>
                    )}

                    {!loading && !error && auctions.length > 0 && filteredAuctions.length === 0 && (
                        <div className="p-12 text-center">
                            <h4 className="font-bold text-gray-800">
                                {activeTab === "active" ? "No active auctions" : "No closed auctions"}
                            </h4>
                            <p className="mt-1 text-sm text-gray-500">
                                {activeTab === "active"
                                    ? "Your running auctions will appear here."
                                    : "Auctions that have ended will appear here."}
                            </p>
                        </div>
                    )}

                    {!loading && !error && filteredAuctions.length > 0 && (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[800px] border-b-2 border-[#2c5f41] text-[13px]">
                                <thead className="bg-[#2c5f41] text-white">
                                    <tr>
                                        {["Crop", "Quantity", "Base Price", "Current Bid", "End Time", "Status", "Actions"].map(
                                            (h) => (
                                                <th key={h} className="h-[47px] px-4 text-center font-bold">
                                                    {h}
                                                </th>
                                            )
                                        )}
                                    </tr>
                                </thead>

                                <tbody>


                                    {filteredAuctions.map((auction, index) => {
                                        const status = getAuctionStatus(auction);

                                        return (
                                            <tr
                                                key={auction._id}
                                                className={`h-[52px] text-center text-[#333] ${index % 2 === 0 ? "bg-[#eeeceb]" : "bg-white"
                                                    }`}
                                            >
                                                <td className="px-4 capitalize">{auction.cropName}</td>

                                                <td className="px-4">
                                                    {auction.quantity} {auction.unit}
                                                </td>

                                                <td className="px-4">{money(auction.startingPrice)}</td>

                                                <td className="px-4">
                                                    {auction.currentBid?.highestBid != null
                                                        ? money(auction.currentBid.highestBid)
                                                        : "No bids"}
                                                </td>

                                                <td className="px-4">
                                                    {formatDate(auction.auctionEndTime)}
                                                </td>

                                                <td className="px-4">
                                                    <span
                                                        className={`inline-block rounded px-2 py-1 text-[13px] ${statusStyles[status]}`}
                                                    >
                                                        {status}
                                                    </span>
                                                </td>

                                                <td className="px-4">
                                                    {status === "Active" ? (
                                                        <div className="flex items-center justify-center gap-1">
                                                            {auction.currentBid?.highestBid != null ? (
                                                                <button
                                                                    disabled
                                                                    title="Auctions can't be edited after bidding has started"
                                                                    className="cursor-not-allowed rounded bg-gray-200 px-2.5 py-1 text-[13px] text-gray-400 "
                                                                >
                                                                    Edit
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    onClick={() => setEditingAuction(auction)}
                                                                    className="rounded bg-[#fdf2a0] px-2.5 py-1 text-[13px] text-black cursor-pointer hover:bg-yellow-200"
                                                                >
                                                                    Edit
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() => handleDelete(auction._id)}
                                                                className="rounded bg-[#f7a8a8] px-2.5 py-1 text-[13px] text-[#7a1515] cursor-pointer hover:bg-red-400"
                                                            >
                                                                Delete
                                                            </button>
                                                            <Link
                                                                to={`/auction/${auction._id}`}
                                                                className="inline-block rounded bg-[#b9f6c8] px-3 py-1 text-[13px] text-black hover:bg-green-300"
                                                            >
                                                                View
                                                            </Link>
                                                        </div>
                                                    ) : (
                                                        <Link
                                                            to={`/auction/${auction._id}`}
                                                            className="inline-block rounded bg-[#b9f6c8] px-3 py-1 text-[13px] text-black hover:bg-green-300"
                                                        >
                                                            View
                                                        </Link>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
            {editingAuction && (
                <EditAuctionModal
                    auction={editingAuction}
                    onClose={() => setEditingAuction(null)}
                    onSaved={(message) => {
                        setEditingAuction(null);
                        setNotice(message);
                        fetchDashboard({ silent: true });
                    }}
                />
            )}
        </div>
    );
};

export default FarmerDashboard;