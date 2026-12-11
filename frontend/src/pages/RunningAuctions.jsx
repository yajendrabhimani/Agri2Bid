import { Link, useLocation, useNavigate } from "react-router-dom";
import { RefreshCw, Leaf, MapPin, ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useState, useRef } from "react";

import api from "@/api/axios";
import { FaUserCircle } from "react-icons/fa";
import BackButton from "@/components/backButton/BackButton";
import { Button } from "@base-ui/react";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/utils/roleRedirect";

/* ---------- helpers ---------- */
const formatEndDate = (endTime) => {
    const date = new Date(endTime);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const ENDING_SOON_MS = 24 * 60 * 60 * 1000; // badge shows when < 24h left

const formatTimeLeft = (endTime, now) => {
    const diff = new Date(endTime).getTime() - now;

    if (!Number.isFinite(diff) || diff <= 0) return "Ended";

    const totalMinutes = Math.floor(diff / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
};

const getPhotoUrl = (photoPath) => {
    const baseURL = api.defaults.baseURL || window.location.origin;
    return new URL(photoPath, baseURL).href;
};

/* ---------- single card ---------- */




const AuctionCard = ({
    auction,
    now,
    isBuyer,
    loggedInUser,
}) => {
    const minimumBid = auction.highestBid ?? auction.startingPrice;

    const hasBids = auction.highestBid != null;

    const displayedBid = hasBids
        ? auction.highestBid
        : auction.startingPrice;

    const msLeft =
        new Date(auction.auctionEndTime).getTime() - now;

    const hasEnded =
        !Number.isFinite(msLeft) || msLeft <= 0;

    const endingSoon =
        !hasEnded && msLeft < ENDING_SOON_MS;

    return (
        <article className="flex flex-col overflow-hidden rounded-2xl bg-[#f8fbf8] shadow-md">

            {/* One photo only */}
            <div className="relative h-52 w-full bg-gray-200">
                {auction.photos?.[0] ? (
                    <img
                        src={getPhotoUrl(auction.photos[0])}
                        alt={auction.cropName}
                        className="block h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-400">
                        No crop photo available
                    </div>
                )}

                {endingSoon && (
                    <span className="absolute right-3 top-3 rounded-xl bg-red-600 px-3 py-1.5 text-sm font-bold text-white shadow">
                        Ending Soon
                    </span>
                )}
            </div>

            {/* Card details */}
            <div className="flex flex-1 flex-col p-4">

                {/* Crop name and category */}
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <h2 className="text-3xl font-bold capitalize text-gray-900!">
                            {auction.cropName}
                        </h2>
                    </div>

                    {auction.category && (
                        <span className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold capitalize text-green-800">
                            {auction.category}
                        </span>
                    )}
                </div>

                {/* Location */}
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-gray-100 px-4 py-3">

                    {/* Location - Left */}
                    <div className="flex min-w-0 items-center gap-2 text-sm text-gray-600">
                        <MapPin size={16} className="shrink-0 text-green-800" />
                        <span className="truncate">
                            {auction.location || "Location not provided"}
                        </span>
                    </div>

                    {/* Item / Variety - Right */}
                    <p className="shrink-0 text-sm font-semibold text-gray-700">
                        Item: <span className="capitalize text-green-800">
                            {auction.variety || auction.cropName}
                        </span>
                    </p>

                </div>

                {/* Current bid and time left */}
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-gray-200 px-4 py-3">
                    <div>
                        <p className="text-xs font-semibold text-gray-500">
                            {hasBids ? "Current Bid:" : "Starting Bid:"}
                        </p>

                        <p className="mt-1 text-lg font-bold text-green-700">
                            ₹{Number(displayedBid).toLocaleString("en-IN")}
                        </p>

                    </div>

                    <div className="text-right">
                        <p className="text-xs font-semibold text-gray-500">
                            Time Left:
                        </p>

                        <p className="mt-1 text-lg font-bold text-red-600">
                            {formatTimeLeft(auction.auctionEndTime, now)}
                        </p>
                    </div>
                </div>

                {/* Exact auction deadline */}
                <div className="mt-3 text-xs text-gray-500">
                    Auction ends:{" "}
                    <span className="font-semibold text-gray-700">
                        {formatEndDate(auction.auctionEndTime)}
                    </span>
                </div>

                {/* Description */}
                <h3 className="mt-4 text-base font-bold text-gray-900">
                    Description
                </h3>

                <p className="mt-2 line-clamp-4 min-h-[5.5rem] text-sm leading-snug text-gray-500">
                    {auction.description || "No description provided."}
                </p>

                {/* Quantity and bid button */}

                {/* Quantity and action button */}
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <p className="text-sm font-semibold text-gray-700">
                        Quantity:{" "}
                        <span className="text-green-800">
                            {auction.quantity} {auction.unit}
                        </span>
                    </p>

                    {hasEnded ? (
                        <Link
                            to={`/auction/${auction._id}`}
                            className="rounded-xl bg-green-700 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-green-800"
                        >
                            See Details
                        </Link>
                    ) : isBuyer ? (
                        <Link
                            to={`/auction/${auction._id}`}
                            className="rounded-xl border-2 border-gray-400 bg-green-900 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-green-950"
                        >
                            Bid Now
                        </Link>
                    ) : loggedInUser ? (
                        <span className="rounded-xl bg-gray-200 px-3 py-2 text-xs font-semibold text-gray-600">
                            Buyers only
                        </span>
                    ) : (
                        <Link
                            to={`/auction/${auction._id}`}
                            className="rounded-xl bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800"
                        >
                            View Auction
                        </Link>
                    )}
                </div>

            </div>
        </article>
    );
};






/* ---------- page ---------- */

const RunningAuctions = () => {
    const [auctions, setAuctions] = useState([]);
    const [bidAmounts, setBidAmounts] = useState({});
    const [openBidId, setOpenBidId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [submittingId, setSubmittingId] = useState(null);
    const [now, setNow] = useState(Date.now());
    const [activeTab, setActiveTab] = useState("ongoing");

    const navigate = useNavigate();
    const location = useLocation();
    const { role } = useAuth();

    const [filters, setFilters] = useState({
        name: "",
        category: "",
        location: "",
        minPrice: "",
        maxPrice: "",
        sortBy: "endingSoon",
    });

    const debounceTimer = useRef(null);

    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState(null);

    let loggedInUser = null;

    try {
        loggedInUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        loggedInUser = null;
    }

    const isBuyer = loggedInUser?.role === "buyer";


    const fetchAuctions = useCallback(async () => {
        try {
            setError("");

            const response = await api.get("/auction/search", {
                params: {
                    name: filters.name,
                    category: filters.category,
                    sortBy: filters.sortBy,
                    tab: activeTab,
                    page: page,
                },
            });

            setAuctions(response.data.auctions || []);
        } catch (err) {
            if (err.response?.status === 404) {
                setAuctions([]);
                setError("");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Failed to load auctions."
                );
            }
        }
    }, [filters, activeTab, page]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        setFilters((prev) => ({
            ...prev,
            [name]: value,
        }));
    };


    useEffect(() => {
        clearTimeout(debounceTimer.current);

        debounceTimer.current = setTimeout(() => {
            fetchAuctions();
        }, 500);

        return () => {
            clearTimeout(debounceTimer.current);
        };
    }, [fetchAuctions]);

    // keeps "Time Left" fresh without refetching
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, []);

    const handleBidChange = (auctionId, value) => {
        setBidAmounts((prev) => ({ ...prev, [auctionId]: value }));
        setMessage("");
        setError("");
    };

    const handlePlaceBid = async (e, auction) => {
        e.preventDefault();

        const auctionId = auction._id;
        const amount = Number(bidAmounts[auctionId]);
        const minimumAmount = auction.highestBid ?? auction.startingPrice;

        if (!Number.isFinite(amount) || amount <= minimumAmount) {
            setError(
                `Your bid must be greater than ₹${minimumAmount.toLocaleString("en-IN")}.`
            );
            return;
        }

        try {
            setSubmittingId(auctionId);
            setError("");
            setMessage("");

            const response = await api.post(`/auction/${auctionId}/bid`, { amount });

            setMessage(response.data.message || "Bid placed successfully!");
            setBidAmounts((prev) => ({ ...prev, [auctionId]: "" }));
            setOpenBidId(null);

            await fetchAuctions();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to place your bid.");

            // Refresh in case another buyer placed a higher    id.
            await fetchAuctions();
        } finally {
            setSubmittingId(null);
        }
    };

    // if (loading) {
    //     return (
    //         <div className="flex min-h-screen items-center justify-center">
    //             <p className="text-gray-600">Loading running auctions...</p>
    //         </div>
    //     );
    // }

    return (
        <div className="min-h-screen bg-[#e3efdf]  px-4 py-8 sm:px-8">
            <div className="mx-auto max-w-7xl">
                {/* Page heading */}
                <div className="mb-6 flex flex-wrap justify-center  justify-between gap-3">
                    <div >
                        <h3 className="text-2xl  font-bold !text-green-900 ">
                            Explore Auctions
                        </h3>

                    </div>

                    {/* <button
                        type="button"
                        onClick={() => {
                            setLoading(true);
                            fetchAuctions();
                            }}
                            className="flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm hover:bg-gray-100"
                    >
                    <RefreshCw size={16} />
                    Refresh
                    </button> */}
                </div>


                <div className="flex justify-center mb-6">
                    <div className="inline-flex items-center gap-1 rounded-xl bg-white p-1.5 shadow-sm border border-gray-200">

                        <button
                            onClick={() => {
                                setActiveTab("ongoing");
                                setPage(1);
                            }}
                            className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${activeTab === "ongoing"
                                ? "bg-green-700 text-white shadow-sm"
                                : "bg-transparent text-gray-600 hover:bg-gray-100"
                                }`}
                        >
                            Ongoing Auctions
                        </button>

                        <button
                            onClick={() => {
                                setActiveTab("closed");
                                setPage(1);
                            }}
                            className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${activeTab === "closed"
                                ? "bg-green-700 text-white shadow-sm"
                                : "bg-transparent text-gray-600 hover:bg-gray-100"
                                }`}
                        >
                            Closed Auctions
                        </button>

                    </div>
                </div>




                <div className="flex mb-2">
                    <button
                        type="button"
                        onClick={() => {
                            navigate(getDashboardPath(role));
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-green-800 px-5 py-3 text-white hover:bg-green-900"
                    >
                        <ArrowLeft size={18} />
                        Back to Dashboard
                    </button>
                </div>
                {/* Search and filters */}
                <div className="mb-6 rounded-xl  bg-white p-4 shadow-sm">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

                        {/* Search */}
                        <div>
                            <label
                                htmlFor="name"
                                className="mb-1 block text-sm font-semibold text-gray-700"
                            >
                                Search Crop
                            </label>

                            <input
                                id="name"
                                name="name"
                                type="text"
                                value={filters.name}
                                onChange={handleFilterChange}
                                placeholder="e.g. Wheat"
                                autoComplete="off"
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                            />
                        </div>

                        {/* Category */}
                        <div>
                            <label
                                htmlFor="category"
                                className="mb-1 block text-sm font-semibold text-gray-700"
                            >
                                Category
                            </label>

                            <select
                                id="category"
                                name="category"
                                value={filters.category}
                                onChange={handleFilterChange}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                            >
                                <option value="">All Categories</option>
                                <option value="grains">Grains</option>
                                <option value="vegetable">Vegetable</option>
                                <option value="fruits">Fruits</option>
                                <option value="Pulses">Pulses</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        {/* Sort */}
                        <div>
                            <label
                                htmlFor="sortBy"
                                className="mb-1 block text-sm font-semibold text-gray-700"
                            >
                                Sort By
                            </label>

                            <select
                                id="sortBy"
                                name="sortBy"
                                value={filters.sortBy}
                                onChange={handleFilterChange}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                            >
                                <option value="endingSoon">Ending Soon</option>
                                <option value="newest">Newest</option>
                                <option value="priceLow">Price: Low to High</option>
                                <option value="priceHigh">Price: High to Low</option>
                            </select>
                        </div>

                    </div>
                </div>




                {/* Feedback */}
                {error && (
                    <div role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {message && (
                    <div role="status" className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {/* Auctions */}
                {auctions.length === 0 ? (
                    <div className="rounded-xl border border-dashed bg-white p-10 text-center">
                        <Leaf className="mx-auto mb-3 text-green-700" size={36} />
                        <h2 className="text-lg font-semibold !text-gray-800">
                            No running auctions
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Active crop auctions will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {auctions.map((auction) => {

                            return (
                                <AuctionCard
                                    key={auction._id}
                                    auction={auction}
                                    now={now}
                                    isBuyer={isBuyer}
                                    loggedInUser={loggedInUser}
                                    bidValue={bidAmounts[auction._id]}
                                    isSubmitting={submittingId === auction._id}
                                    isBidOpen={openBidId === auction._id}
                                    onToggleBid={() =>
                                        setOpenBidId((id) =>
                                            id === auction._id ? null : auction._id
                                        )
                                    }
                                    onBidChange={(value) =>
                                        handleBidChange(auction._id, value)
                                    }
                                    onSubmitBid={(e) => handlePlaceBid(e, auction)}
                                />
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default RunningAuctions;