
export const validateAuctionForm = (form, photos) => {
    if (photos.length < 3 || photos.length > 5) {
        return 'Please upload between 3 and 5 crop photos.'
    }

    if (!Number.isFinite(Number(form.quantity)) || Number(form.quantity) <= 0 || !Number.isFinite(Number(form.startingPrice)) || Number(form.startingPrice) <= 0) {
        return 'Quantity and starting price must be greater than zero.'
    }

    if (!form.auctionEndDate || !form.auctionEndTime) {
        return 'Please select the auction end date and time.'
    }

    const endTime = new Date(
        `${form.auctionEndDate}T${form.auctionEndTime}`
    )

    const now = new Date()
    const maxAuctionTime = new Date(
        now.getTime() + 15 * 24 * 60 * 60 * 1000
    )

    if (Number.isNaN(endTime.getTime()) || endTime <= now) {
        return 'Auction end date and time must be in the future.'
    }

    if (endTime > maxAuctionTime) {
        return 'An auction cannot last longer than 15 days.'
    }

    return ''
}
