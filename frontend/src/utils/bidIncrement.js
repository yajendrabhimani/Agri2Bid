// utils/bidIncrement.js   (backend)
// The identical file is copied to the frontend as src/utils/bidIncrement.js,
// so the page and the server always apply the same rule.

const BASE_INCREMENT = 100;

// Checked from the highest tier down. The tier is chosen by the CURRENT price.
export const BID_INCREMENT_TIERS = [
    { above: 39999, increment: 500 },
    { above: 19999, increment: 200 },
];

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

// how much a new bid must beat the current price by
export const getMinIncrement = (currentPrice) => {
    const price = Number(currentPrice) || 0;
    const tier = BID_INCREMENT_TIERS.find((t) => price > t.above);
    return tier ? tier.increment : BASE_INCREMENT;
};

// the smallest bid that is accepted right now
export const getMinimumBid = (currentPrice) => {
    return (Number(currentPrice) || 0) + getMinIncrement(currentPrice);
}

// returns an error message, or null when the bid is acceptable
export const validateBidAmount = (amount, currentPrice) => {
    const bid = Number(amount);

    if (!Number.isFinite(bid) || bid <= 0) return "Enter a valid bid amount.";

    const minimum = getMinimumBid(currentPrice);
    if (bid < minimum) {
        return `Your bid must be at least ${inr(minimum)}, which is ${inr(getMinIncrement(currentPrice))} more than the current price of ${inr(currentPrice)}.`;
    }

    return null;
};

// one-line explanation for the bidding box
// export const BID_RULE_TEXT =
//     `Each bid must be at least ${inr(BASE_INCREMENT)} higher than the current price ` +
//     `(${BID_INCREMENT_TIERS.slice().reverse().map((t) => `${inr(t.increment)} above ${inr(t.above)}`).join(", ")}).`;