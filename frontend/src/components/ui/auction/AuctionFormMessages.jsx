
import { CheckCircle2 } from 'lucide-react'

const AuctionFormMessages = ({ error, createdAuction, onBack }) => {
  return (
    <>
      {error && (
        <div
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {createdAuction && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 size={20} />
            Crop listing created successfully!
          </div>

          <p className="mt-2 text-sm">
            Crop: {createdAuction.cropName}
          </p>

          <p className="text-sm">
            Listing ID: {createdAuction._id}
          </p>

          <p className="mt-1 text-xs">
            Your listing has been created.
          </p>

          <button
            type="button"
            onClick={onBack}
            className="mt-3 rounded-md bg-green-800 px-4 py-2 text-sm font-semibold text-white hover:bg-green-900"
          >
            Back to dashboard
          </button>
        </div>
      )}
    </>
  )
}

export default AuctionFormMessages
