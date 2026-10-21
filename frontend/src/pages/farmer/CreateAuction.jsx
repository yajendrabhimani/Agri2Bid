
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import api from '@/api/axios'
import logo from '../../assets/logo.png'

import CropDetailsForm from '../../components/ui/auction/CropDetailsForm'
import AuctionSchedule from '../../components/ui/auction/AuctionSchedule'
import PhotoUpload from '../../components/ui/auction/PhotoUpload'
import AuctionFormMessages from '../../components/ui/auction/AuctionFormMessages'
import { validateAuctionForm } from '../../utils/auctionValidation'
import { useAuth } from '@/context/AuthContext'


const initialForm = {
  cropName: '',
  category: '',
  quantity: '',
  unit: 'kg',
  startingPrice: '',
  location: '',
  variety: '',
  description: '',
  auctionEndDate: '',
  auctionEndTime: '',
}


const formatLocalDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  
  return `${year}-${month}-${day}`
}

const formatLocalTime = (date) => {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${hours}:${minutes}`
}

const CreateAuction = () => {
  const { logout } = useAuth()
  
  const [form, setForm] = useState(initialForm)
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [createdAuction, setCreatedAuction] = useState(null)
  
  const navigate = useNavigate();
  // Allow auction dates from today through 15 days ahead.
  const minDate = new Date()
  minDate.setHours(0, 0, 0, 0)

  const maxDate = new Date(minDate)
  maxDate.setDate(maxDate.getDate() + 15)

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
  }

  const handleDateChange = (date) => {
    setForm((previous) => ({
      ...previous,
      auctionEndDate: date ? formatLocalDate(date) : '',
    }))

    setError('')
  }

  const handleTimeChange = (date) => {
    setForm((previous) => ({
      ...previous,
      auctionEndTime: date ? formatLocalTime(date) : '',
    }))

    setError('')
  }

  const handleLogout = () => {
    localStorage.removeItem("accessToken")
    localStorage.removeItem("refreshToken")
    return 
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setCreatedAuction(null)

    const validationError = validateAuctionForm(form, photos)

    if (validationError) {
      setError(validationError)
      return
    }

    const endTime = new Date(
      `${form.auctionEndDate}T${form.auctionEndTime}`
    )

    const formData = new FormData()

    formData.append('cropName', form.cropName.trim())
    formData.append('category', form.category)
    formData.append('quantity', form.quantity)
    formData.append('unit', form.unit)
    formData.append('startingPrice', form.startingPrice)
    formData.append('location', form.location.trim())
    formData.append('description', form.description.trim())
    formData.append('auctionEndTime', endTime.toISOString())

    if (form.variety.trim()) {
      formData.append('variety', form.variety.trim())
    }

    photos.forEach((photo) => {
      formData.append('photos', photo)
    })

    try {
      setLoading(true)

      const response = await api.post('/auction/create', formData)

      if (response.data.success) {
        setCreatedAuction(response.data.auction)
        setForm(initialForm)
        setPhotos([])
        navigate("/auctions");
      }
      else {
        setError(response.data.message || 'Unable to create listing.')
      }
    }
    catch (err) {
      const issues = err.response?.data?.errors
      const firstIssue = issues?.[0]?.message

      setError(
        firstIssue ||
        err.response?.data?.message ||
        err.message ||
        'Something went wrong while creating your listing.'
      )
    }
    finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >
          {/* Page header */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              // onClick={() => navigate('/farmer')}
              onClick={() => {
                handleLogout()
                navigate('/login') 
              }}
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-green-800"
            >
              <ArrowLeft size={18} />
              Back to dashboard
            </button>

            <img
              src={logo}
              alt="Agri2Bid Logo"
              className="h-16 w-20 object-contain"
            />
          </div>

          <div className='mt-[-20px]'>
            <h2 className="text-xl font-bold !text-green-900">
              Create Your Listing
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Enter your crop details and photos to start selling.
            </p>
          </div>

          {/* Crop details component */}
          <CropDetailsForm
            form={form}
            handleChange={handleChange}
          />

          {/* Date and time component */}
          <AuctionSchedule
            form={form}
            onDateChange={handleDateChange}
            onTimeChange={handleTimeChange}
            minDate={minDate}
            maxDate={maxDate}
          />

          {/* Photo upload component */}
          <PhotoUpload
            photos={photos}
            setPhotos={setPhotos}
            setError={setError}
          />

          {/* Error and success messages */}
          <AuctionFormMessages
            error={error}
            createdAuction={createdAuction}
            onBack={() => navigate('/farmer')}
          />

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-green-800 px-4 py-3 font-semibold text-white hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Creating listing...' : 'Start Auction'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default CreateAuction
