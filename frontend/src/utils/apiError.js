// src/utils/apiError.js
// Turns any failed API call into one clear sentence for the user.
export const getApiError = (error, fallback = "Something went wrong. Please try again.") => {
    // no response at all: server down, wrong address, or no internet
    if (!error.response) {
        console.log("login error: ", error)
        return error.code === "ECONNABORTED"
            ? "The server took too long to respond. Please try again."
            : "Registered email and Password is not matching.";
    }

    const { status, data } = error.response;

    if (status === 429) return data?.message || "Too many attempts. Please wait a few minutes and try again.";
    if (status >= 500) return "Something went wrong on our side. Please try again in a moment.";

    return data?.message || data?.error || fallback;
};