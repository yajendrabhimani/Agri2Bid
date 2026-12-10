import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Leaf } from "lucide-react";
import api from "../api/axios";
import { Button } from "@base-ui/react";
import { getMinIncrement, getMinimumBid, validateBidAmount } from "../utils/bidIncrement";

/* ---------- helpers ---------- */

const getPhotoUrl = (photoPath) => {
  if (!photoPath) return "";
  const baseURL = api.defaults.baseURL || window.location.origin;
  return new URL(photoPath, baseURL).href;
};

const pad = (n) => String(n).padStart(2, "0");

// Splits remaining milliseconds into hours / minutes / seconds.
// Hours include whole days (e.g. 1d 11h -> 35 hours).
const getCountdown = (endTime) => {
  const remaining = endTime ? new Date(endTime).getTime() - Date.now() : 0;

  if (!Number.isFinite(remaining) || remaining <= 0) {
    return { hours: "00", minutes: "00", seconds: "00", ended: true };
  }

  const totalSeconds = Math.floor(remaining / 1000);

  return {
    hours: pad(Math.floor(totalSeconds / 3600)),
    minutes: pad(Math.floor((totalSeconds % 3600) / 60)),
    seconds: pad(totalSeconds % 60),
    ended: false,
  };
};

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const timeAgo = (date) => {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);

  if (!Number.isFinite(minutes) || minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  return `${Math.floor(hours / 24)} d ago`;
};

const money = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

/* ---------- small UI pieces ---------- */

const InfoTile = ({ label, value }) => (
  <div className="rounded-lg border border-gray-300/60 bg-gray-200/70 px-3 py-3">
    <p className="text-xs text-gray-600">{label}</p>
    <p className="mt-2 text-sm font-bold text-green-950">{value}</p>
  </div>
);

const TimeBox = ({ value, label }) => (
  <div className="text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-white/15 text-xl font-bold text-white">
      {value}
    </div>
    <p className="mt-2 text-xs text-white/90">{label}</p>
  </div>
);

/* ---------- page ---------- */

export default function AuctionDetails() {
  const { auctionId } = useParams();

  const [auction, setAuction] = useState(null);
  const [recentBids, setRecentBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePhoto, setActivePhoto] = useState(0);
  const [bidAmount, setBidAmount] = useState("");
  const [placingBid, setPlacingBid] = useState(false);
  const [message, setMessage] = useState("");
  const [countdown, setCountdown] = useState(getCountdown(null));
  const navigation = useNavigate()

  let loggedInUser = null;
  try {
    loggedInUser = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    loggedInUser = null;
  }
  const isBuyer = loggedInUser?.role === "buyer";

  // const fetchAuction = useCallback(async () => {
  //   try {
  //     setError("");

  //     // Reuse the running-auctions API to find this auction.
  //     const response = await api.get("/auction/running");
  //     const auctions = response.data.auctions || [];

  //     const foundAuction = auctions.find(
  //       (item) => String(item._id) === String(auctionId)
  //     );

  //     if (!foundAuction) {
  //       setAuction(null);
  //       setError("Auction not found or no longer running.");
  //       return;
  //     }

  //     setAuction(foundAuction);

  //     setRecentBids(foundAuction.recentBids || []);
  //   } catch (err) {
  //     setError(
  //       err.response?.data?.message ||
  //       "Unable to load auction details. Please try again."
  //     );
  //   } finally {
  //     setLoading(false);
  //   }
  // }, [auctionId]);




  const fetchAuction = useCallback(async () => {
    try {
      setError("");

      const response = await api.get(`/auction/${auctionId}`);

      const foundAuction = response.data.auction;

      if (!foundAuction) {
        setAuction(null);
        setError("Auction not found.");
        return;
      }

      setAuction(foundAuction);
      setRecentBids(foundAuction.recentBids || []);

    } catch (err) {
      console.error("Auction fetching error:", err);

      setAuction(null);
      setError(
        err.response?.data?.message ||
        "Unable to load auction details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [auctionId]);


  useEffect(() => {
    fetchAuction();
  }, [fetchAuction]);

  const photos = auction?.photos || [];

  // Automatically change the photo every 4.5 seconds.
  useEffect(() => {
    if (photos.length <= 1) return;

    const intervalId = setInterval(() => {
      setActivePhoto((current) => (current + 1) % photos.length);
    }, 4500);

    return () => clearInterval(intervalId);
  }, [photos.length]);

  useEffect(() => {
    setActivePhoto(0);
  }, [auctionId]);

  // Update the countdown every second.
  useEffect(() => {
    if (!auction?.auctionEndTime) return;

    const tick = () => setCountdown(getCountdown(auction.auctionEndTime));

    tick();
    const intervalId = setInterval(tick, 1000);

    return () => clearInterval(intervalId);
  }, [auction?.auctionEndTime]);

  const currentBid = auction?.highestBid ?? auction?.startingPrice ?? 0;
  const auctionEnded = !auction || countdown.ended;


  const bidCount = auction?.bidCount ?? (Array.isArray(auction?.bids) ? auction.bids.length : null);

  const showPreviousPhoto = () =>
    setActivePhoto((current) => (current === 0 ? photos.length - 1 : current - 1));

  const showNextPhoto = () =>
    setActivePhoto((current) => (current + 1) % photos.length);

  const handlePlaceBid = async (event) => {
    event.preventDefault();
    setMessage("");

    // const amount = Number(bidAmount);

    const amount = Number(bidAmount);

    const problem = validateBidAmount(amount, currentBid);
    if (problem) {
      setMessage(problem);
      return;
    }

    try {
      setPlacingBid(true);

      await api.post(`/auction/${auctionId}/bid`, { amount });

      setMessage("Bid placed successfully!");
      setBidAmount("");

      // Refresh auction + recent bids
      await fetchAuction();
    } catch (err) {
      setMessage(err.response?.data?.message || "Unable to place your bid. Please try again.");
      await fetchAuction();
    } finally {
      setPlacingBid(false);
    }
  };

  const formatBidTime = (date) => {
    if (!date) return "Time unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      // year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#e3efdf]">
        <p className="text-lg text-green-900">Loading auction details...</p>
      </div>
    );
  }

  if (error || !auction) {
    return (
      <div className="min-h-screen bg-[#e3efdf] p-6">
        <div className="mx-auto max-w-3xl rounded-xl bg-white p-8 text-center shadow-sm">
          <p className="mb-5 text-red-600">{error || "Auction not found."}</p>
          <Button
            to="/auctions"
            className="inline-flex items-center gap-2 rounded-lg bg-green-800 px-5 py-3 text-white hover:bg-green-900"
          >
            <ArrowLeft size={18} />
            Back to Auctions
          </Button>
        </div>
      </div>
    );
  }

  const increment = getMinIncrement(currentBid);
  const minimumBid = getMinimumBid(currentBid);

  return (
    <div className="min-h-screen bg-[#e3efdf] px-4 pb-10 pt-6 sm:px-8">
      <h3 className="mb-6 text-center text-3xl font-bold !text-green-900">
        {auctionEnded ? "Auction Details" : "Place Your Bid"}
      </h3>

      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* ============ LEFT: product ============ */}
        <section className="min-w-0 rounded-xl bg-white p-5 shadow-sm sm:p-7">
          <Link
            to="/auctions"
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-green-900 hover:underline"
          >
            <ArrowLeft size={16} />
            Back to Auctions
          </Link>

          <div className="flex flex-col gap-5 md:flex-row">
            {/* Photo + carousel controls */}
            <div className="md:w-[48%] md:shrink-0">
              <div className="relative overflow-hidden rounded-xl bg-gray-100">
                {photos.length > 0 ? (
                  <img
                    src={getPhotoUrl(photos[activePhoto])}
                    alt={`${auction.cropName} - photo ${activePhoto + 1}`}
                    className="h-64 w-full object-cover md:h-[230px]"
                  />
                ) : (
                  <div className="flex h-64 items-center justify-center text-gray-400 md:h-[230px]">
                    <div className="text-center">
                      <Leaf size={40} className="mx-auto mb-2" />
                      No photos available
                    </div>
                  </div>
                )}

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={showPreviousPhoto}
                      aria-label="Previous photo"
                      className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow hover:bg-white"
                    >
                      <ChevronLeft size={20} />
                    </button>

                    <button
                      type="button"
                      onClick={showNextPhoto}
                      aria-label="Next photo"
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow hover:bg-white"
                    >
                      <ChevronRight size={20} />
                    </button>

                    <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-0.5 text-xs text-white">
                      {activePhoto + 1} / {photos.length}
                    </span>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {photos.map((photo, index) => (
                    <button
                      key={`${photo}-${index}`}
                      type="button"
                      onClick={() => setActivePhoto(index)}
                      aria-label={`View photo ${index + 1}`}
                      aria-pressed={activePhoto === index}
                      className={`shrink-0 overflow-hidden rounded-md border-2 ${activePhoto === index
                        ? "border-green-700"
                        : "border-transparent"
                        }`}
                    >
                      <img
                        src={getPhotoUrl(photo)}
                        alt={`Crop thumbnail ${index + 1}`}
                        className="h-12 w-16 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title + info tiles */}
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold capitalize !text-green-950">
                {auction.cropName}
              </h2>

              <p className="mt-3 text-xs text-gray-600">
                Category:{" "}
                <span className="font-semibold capitalize">
                  {auction.category || "Crop"}
                </span>
                {auction.variety && (
                  <>
                    {" "}
                    · Variety:{" "}
                    <span className="font-semibold">{auction.variety}</span>
                  </>
                )}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <InfoTile
                  label="Quantity"
                  value={`${auction.quantity} ${auction.unit || ""}`}
                />
                <InfoTile
                  label="Starting Price"
                  value={money(auction.startingPrice)}
                />
                <InfoTile
                  label="Location"
                  value={auction.location || "Not provided"}
                />
                <InfoTile
                  label="Ends On"
                  value={formatDate(auction.auctionEndTime)}
                />

                {/* Show only if your backend provides them */}
                {auction.quality && (
                  <InfoTile label="Quality" value={auction.quality} />
                )}
                {auction.harvestDate && (
                  <InfoTile
                    label="Harvest Date"
                    value={new Date(auction.harvestDate).toLocaleDateString(
                      "en-IN",
                      { month: "short", year: "numeric" }
                    )}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mt-7">
            <h3 className="text-sm font-bold text-green-950">
              Product Description
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-600">
              {auction.description || "No description provided."}
            </p>
          </div>

          {/* Seller */}
          <div className="mt-6">

            <div className="mt-3 rounded-lg border border-gray-300/60 bg-gray-200/70 px-2 py-2">
              <h3 className="text-sm font-bold text-green-950 mb-2">
                Seller Information
              </h3>
              <p className="font-bold text-green-950 px-2 py-1">
                {auction.farmer?.name || "Farmer"}
              </p>
              <p className="mt-3 text-sm text-gray-500">
                {auction.farmer?.location || auction.location || "Location not provided"}
              </p>
            </div>
          </div>
        </section>

        {/* ============ RIGHT: bidding ============ */}
        <aside className="min-w-0 rounded-xl bg-white p-4 shadow-sm lg:sticky lg:top-6">
          {/* Countdown */}
          <div
            className={`rounded-lg px-4 py-5 text-center transition-colors duration-300 ${auctionEnded ? "bg-red-700" : "bg-green-800"
              }`}
          >
            <p className="text-xs font-medium text-white">
              {auctionEnded ? "Auction Ended" : "Auction Ends In"}
            </p>

            <div className="mt-3 flex items-start justify-center gap-2">
              <TimeBox value={countdown.hours} label="Hours" />
              <span className="pt-3 text-lg font-bold text-white">:</span>
              <TimeBox value={countdown.minutes} label="Minutes" />
              <span className="pt-3 text-lg font-bold text-white">:</span>
              <TimeBox value={countdown.seconds} label="Seconds" />
            </div>
          </div>


          {/* Auction Result - only for ended auctions */}
          {auctionEnded && (
            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
              <h3 className="text-base font-bold text-green-950">
                Auction Result
              </h3>

              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-xs text-gray-500">Winner</p>
                  <p className="mt-1 text-lg font-bold text-green-900">
                    {auction.winner?.name || "No winner declared"}
                  </p>
                </div>

                <div className="border-t border-green-200 pt-3">
                  <p className="text-xs text-gray-500">Winning Price</p>
                  <p className="mt-1 text-2xl font-bold text-green-800">
                    {Number(auction.winningBid) > 0
                      ? money(auction.winningBid)
                      : "No winning bid"}
                  </p>
                </div>
              </div>
            </div>
          )}


          {/* Highest bid */}
          {/* <div className="mt-4 rounded-lg border border-gray-300/60 bg-gray-200/70 px-4 py-6 text-center">
            <p className="text-xs text-gray-600">
              {auctionEnded
                ? "Final Winning Price"
                : auction.highestBid != null
                  ? "Current Highest Bid"
                  : "Starting Bid"}
            </p>
            <p className="mt-3 text-2xl font-bold text-green-950">
              {money(currentBid)}
            </p>
            {bidCount != null && (
              <p className="mt-3 text-xs text-gray-400">
                {bidCount} {bidCount === 1 ? "bid" : "bids"} placed
              </p>
            )}
          </div> */}

          {/* Bid form */}
          <div className="mt-5">
            {isBuyer ? (
              auctionEnded ? (
                <div className="">

                </div>
              ) : (
                <form onSubmit={handlePlaceBid}>
                  <label
                    htmlFor="bidAmount"
                    className="mb-2 block text-xs text-gray-600"
                  >
                    Your Bid Amount
                  </label>

                  <div className="flex items-center rounded-lg border border-gray-200 bg-white px-3 focus-within:border-green-700 focus-within:ring-2 focus-within:ring-green-100">
                    <span className="mr-2 text-sm text-gray-700">₹</span>
                    <input
                      id="bidAmount"
                      type="number"
                      min={minimumBid}
                      step="any"
                      required
                      value={bidAmount}
                      onChange={(event) => setBidAmount(event.target.value)}
                      placeholder={String(minimumBid)}
                      className="h-11 w-full bg-transparent text-sm outline-none"
                    />
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    Minimum bid: {""}
                    <span className="font-semibold text-gray-700">{money(minimumBid)}</span>{" "}
                    ({money(increment)} more than the current price)
                  </p>
                  {/* <p className="mt-1 text-[11px] leading-snug text-gray-400">{BID_RULE_TEXT}</p> */}

                  <button
                    type="submit"
                    disabled={placingBid}
                    className="mt-3 w-full rounded-md bg-green-800 py-2.5 text-sm font-semibold text-white transition hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {placingBid ? "Placing Bid..." : "Place Bid"}
                  </button>

                  {message && (
                    <p
                      role="status"
                      className={`mt-3 text-sm ${message.includes("successfully")
                        ? "text-green-700"
                        : "text-red-600"
                        }`}
                    >
                      {message}
                    </p>
                  )}
                </form>
              )
            ) : loggedInUser ? (
              <div className="rounded-lg bg-gray-100 p-4 text-center text-sm text-gray-700">
                Only buyer accounts can place bids.
              </div>
            ) : (
              <Link
                to="/"
                className="block rounded-md bg-green-800 py-2.5 text-center text-sm font-semibold text-white hover:bg-green-900"
              >
                Login to Place a Bid
              </Link>
            )}
          </div>

          {/* Recent bids: only when the backend sends a bids array */}

          {/* Recent Bidding History */}
          <div className="mt-5 w-full custom-scrollbar rounded-xl border border-gray-200 bg-white p-4 shadow-sm">

            {/* Heading */}
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-green-950">
                Recent Bidding History
              </h3>

              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                {recentBids.length} Bids
              </span>
            </div>

            {/* Bidding List */}
            {recentBids.length > 0 ? (
              <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">

                {recentBids.map((bid, index) => (
                  <li
                    key={bid._id || index}
                    className="flex items-center justify-between gap-3 rounded-lg bg-gray-100 px-3 py-3"
                  >
                    {/* Bidder information */}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {bid.buyer?.name || bid.bidderName || "Buyer"}
                      </p>

                      {(bid.createdAt || bid.time) && (
                        <p className="mt-1 text-xs text-gray-500">
                          {formatBidTime(bid.createdAt || bid.time)}
                        </p>
                      )}
                    </div>

                    {/* Bid amount */}
                    <p className="shrink-0 text-sm font-bold text-green-800">
                      {money(bid.amount)}
                    </p>
                  </li>
                ))}

              </ul>
            ) : (
              <div className="rounded-lg bg-gray-100 px-3 py-8 text-center">
                <p className="text-sm font-medium text-gray-600">
                  No bids placed yet.
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Be the first one to place a bid!
                </p>
              </div>
            )}
          </div>

        </aside>
      </div>
    </div>
  );
}