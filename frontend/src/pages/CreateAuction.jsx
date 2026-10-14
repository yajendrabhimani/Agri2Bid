
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ImagePlus, X, CheckCircle2 } from 'lucide-react'
import { Button } from '@base-ui/react'
import api from '@/api/axios'
import logo from '../assets/logo.png'

const initialForm = {
  cropName: '',
  category: '',
  quantity: '',
  unit: 'kg',
  startingPrice: '',
  location: '',
}

const CreateAuction = () => {
  const navigate = useNavigate()

  const [form, setForm] = useState(initialForm)
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [createdAuction, setCreatedAuction] = useState(null)

  const [photoPreviews, setPhotoPreviews] = useState([])

  useEffect(() => {
    const previews = photos.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }))

    setPhotoPreviews(previews)

    return () => {
      previews.forEach(({ url }) => URL.revokeObjectURL(url))
    }
  }, [photos])

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handlePhotoChange = (e) => {
    const selectedFiles = Array.from(e.target.files || [])

    setPhotos((previous) => [...previous, ...selectedFiles])
    e.target.value = ''
  }

  const removePhoto = (indexToRemove) => {
    setPhotos((previous) =>
      previous.filter((_, index) => index !== indexToRemove)
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setCreatedAuction(null)

    if (photos.length === 0) {
      setError('Please upload at least one crop photo.')
      return
    }

    if (
      Number(form.quantity) <= 0 ||
      Number(form.startingPrice) <= 0
    ) {
      setError('Quantity and starting price must be greater than zero.')
      return
    }

    const formData = new FormData()

    formData.append('cropName', form.cropName.trim())
    formData.append('category', form.category)
    formData.append('quantity', form.quantity)
    formData.append('unit', form.unit)
    formData.append('startingPrice', form.startingPrice)
    formData.append('location', form.location.trim())

    photos.forEach((photo) => {
      formData.append('photos', photo)
    })

    try {
      setLoading(true)

      // Replace this URL with your actual backend route.
      const response = await api.post('/auction/create', formData)

      if (response.data.success) {
        setCreatedAuction(response.data.auction)
        setForm(initialForm)
        setPhotos([])
      } else {
        setError(response.data.message || 'Unable to create listing.')
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Something went wrong while creating your listing.'
      )
    } finally {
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
          <button
            type="button"
            onClick={() => navigate('/farmer')}
            className="mb-5 flex items-center gap-2 text-sm text-slate-600 hover:text-green-800"
          >
            <ArrowLeft size={18} />
            Back to dashboard
          <img
            src={logo}
            alt="Agri2Bid Logo"
            className="w-19 h-18 ml-40 mx-auto object-contain"
          />
          </button>

          <div className="mb-6">


            <h2 className="text-sm font-bold !text-green-900">
              Create Your Listing
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your crop details and photos to start selling.
            </p>
          </div>
          {/* Crop details */}
          <section className="space-y-4">

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cropName" className="mb-1 block text-sm font-medium">
                  Crop name
                </label>
                <input
                  id="cropName"
                  name="cropName"
                  value={form.cropName}
                  onChange={handleChange}
                  placeholder="e.g. Wheat"
                  required
                  className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-green-700"
                />
              </div>

              <div>
                <label htmlFor="category" className="mb-1 block text-sm font-medium">
                  Category
                </label>
                <select
                  id="category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 outline-none focus:border-green-700"
                >
                  <option value="">Select category</option>
                  <option value="grains">Grains</option>
                  <option value="vegetables">Vegetables</option>
                  <option value="fruits">Fruits</option>
                  <option value="pulses">Pulses</option>
                  <option value="spices">Spices</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="quantity" className="mb-1 block text-sm font-medium">
                  Quantity
                </label>
                <input
                  id="quantity"
                  name="quantity"
                  type="number"
                  min="0.01"
                  step="any"
                  value={form.quantity}
                  onChange={handleChange}
                  placeholder="e.g. 100"
                  required
                  className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-green-700"
                />
              </div>

              <div>
                <label htmlFor="unit" className="mb-1 block text-sm font-medium">
                  Unit
                </label>
                <select
                  id="unit"
                  name="unit"
                  value={form.unit}
                  onChange={handleChange}
                  required
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 outline-none focus:border-green-700"
                >
                  <option value="kg">Kilograms (kg)</option>
                  <option value="quintal">Quintal</option>
                  <option value="ton">Tonnes</option>
                </select>
              </div>

              <div>
                <label htmlFor="startingPrice" className="mb-1 block text-sm font-medium">
                  Starting price (₹)
                </label>
                <input
                  id="startingPrice"
                  name="startingPrice"
                  type="number"
                  min="0.01"
                  step="any"
                  value={form.startingPrice}
                  onChange={handleChange}
                  placeholder="e.g. 2500"
                  required
                  className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-green-700"
                />
              </div>

              <div>
                <label htmlFor="location" className="mb-1 block text-sm font-medium">
                  Crop location
                </label>
                <input
                  id="location"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g. Ahmedabad, Gujarat"
                  required
                  className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-green-700"
                />
              </div>
            </div>
          </section>

          {/* Photo upload */}
          <section className="space-y-3">
            <h2 className="font-semibold !text-slate-800">
              Crop photos
            </h2>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 px-4 py-8 text-center hover:border-green-600 hover:bg-green-50">
              <ImagePlus size={32} className="mb-2 text-green-800" />
              <span className="font-medium text-slate-700">
                Click to upload photos
              </span>
              <span className="mt-1 text-xs text-slate-500">
                Image formatt should be JPG, PNG
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>

            {photos.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photoPreviews.map(({ file, url }, index) => (
                  <div key={`${file.name}-${index}`} className="relative">
                    <img
                      src={url}
                      alt={file.name}
                      className="h-32 w-full rounded-lg border object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      aria-label={`Remove ${file.name}`}
                      className="absolute right-2 top-2 rounded-full bg-white p-1 text-red-600 shadow"
                    >
                      <X size={16} />
                    </button>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {file.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {error && (
            <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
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
              <p className="mt-1 text-xs text-green-800">
                Your listing has been created
              </p>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-green-800 px-4 py-3 font-semibold text-white hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Creating listing...' : 'Start Auction'}
          </Button>
        </form>
      </div>
    </div>
  )
}

export default CreateAuction
