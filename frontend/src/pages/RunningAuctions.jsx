import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Leaf, MapPin } from "lucide-react";

import api from "@/api/axios";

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
    const msLeft = new Date(auction.auctionEndTime).getTime() - now;
    const hasEnded = !Number.isFinite(msLeft) || msLeft <= 0;
    const endingSoon = !hasEnded && msLeft < ENDING_SOON_MS;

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
                        <h2 className="text-xl font-bold capitalize text-gray-900">
                            {auction.cropName}
                        </h2>

                        {auction.variety && (
                            <p className="mt-1 text-sm text-gray-500">
                                Variety:{" "}
                                <span className="font-semibold text-gray-700">
                                    {auction.variety}
                                </span>
                            </p>
                        )}
                    </div>

                    {auction.category && (
                        <span className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold capitalize text-green-800">
                            {auction.category}
                        </span>
                    )}
                </div>

                {/* Location */}
                <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={16} className="shrink-0 text-green-800" />
                    <span>{auction.location || "Location not provided"}</span>
                </div>

                {/* Current bid and time left */}
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-gray-200 px-4 py-3">
                    <div>
                        <p className="text-xs font-semibold text-gray-500">
                            {auction.highestBid != null
                                ? "Current Bid:"
                                : "Starting Bid:"}
                        </p>
                        <p className="mt-1 text-lg font-bold text-green-700">
                            ₹{Number(minimumBid).toLocaleString("en-IN")}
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
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <p className="text-sm font-semibold text-gray-700">
                        Quantity:{" "}
                        <span className="text-green-800">
                            {auction.quantity} {auction.unit}
                        </span>
                    </p>

                    {isBuyer ? (
                        <Link
                            to={`/auction/${auction._id}`}
                            className={`rounded-xl border-2 border-gray-400 bg-green-900 px-4 py-2 text-sm font-bold text-white shadow hover:bg-green-950 ${hasEnded ? "pointer-events-none opacity-60" : ""
                                }`}
                            aria-disabled={hasEnded}
                            onClick={(e) => {
                                if (hasEnded) e.preventDefault();
                            }}
                        >
                            {hasEnded ? "Ended" : "Bid Now"}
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
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [submittingId, setSubmittingId] = useState(null);
    const [now, setNow] = useState(Date.now());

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

            const response = await api.get("/auction/running");

            setAuctions(response.data.auctions || []);
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to load running auctions."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAuctions();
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

            // Refresh in case another buyer placed a higher bid.
            await fetchAuctions();
        } finally {
            setSubmittingId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-gray-600">Loading running auctions...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#e3efdf]  px-4 py-8 sm:px-8">
            <div className="mx-auto max-w-7xl">
                {/* Page heading */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div >
                        <h3 className="text-2xl font-bold !text-green-900 ">
                            Running Auctions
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
                        {auctions.map((auction) => (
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
                                onBidChange={(value) => handleBidChange(auction._id, value)}
                                onSubmitBid={(e) => handlePlaceBid(e, auction)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default RunningAuctions;