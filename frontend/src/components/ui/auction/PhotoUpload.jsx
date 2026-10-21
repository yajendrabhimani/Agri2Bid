
import { useEffect, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'

const PhotoUpload = ({ photos, setPhotos, setError }) => {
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

    const handlePhotoChange = (e) => {
        const selectedFiles = Array.from(e.target.files || [])
        e.target.value = ''

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp',
        ]

        if (photos.length + selectedFiles.length > 5) {
            setError('You can upload a maximum of 5 photos.')
            return
        }

        const invalidFile = selectedFiles.find(
            (file) =>
                !allowedTypes.includes(file.type) ||
                file.size > 5 * 1024 * 1024
        )

        if (invalidFile) {
            setError('Use JPG, PNG, or WEBP images, each no larger than 5 MB.')
            return
        }

        setError('')
        setPhotos((previous) => [...previous, ...selectedFiles])
    }

    const removePhoto = (indexToRemove) => {
        setPhotos((previous) =>
            previous.filter((_, index) => index !== indexToRemove)
        )
        setError('')
    }

    return (
        <section className="space-y-3">
            <h2 className="font-semibold !text-slate-800">Upload Crop photos</h2>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 px-4 py-8 text-center hover:border-green-600 hover:bg-green-50">
                <ImagePlus size={32} className="mb-2 text-green-800" />

                <span className="font-medium text-slate-700">
                    Click to upload photos
                </span>

                <span className="mt-1 text-xs text-slate-500">
                    Upload 3–5 JPG, PNG, or WEBP images (max 5 MB each)
                </span>

                <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoChange}
                    className="hidden"
                />
            </label>

            <p className="text-sm text-slate-600">
                {photos.length} of 5 photos selected
            </p>

            {photoPreviews.length > 0 && (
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
    )
}

export default PhotoUpload
