
const CropDetailsForm = ({ form, handleChange }) => {
  return (

      <section className="space-y-4">
        <div className="border border-green-800 w-full"></div>
      <h2 className="font-semibold !text-slate-800">
        Crop details
      </h2>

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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
          >
            <option value="">Select category</option>
            <option value="grains">Grains</option>
            <option value="vegetable">Vegetables</option>
            <option value="fruits">Fruits</option>
            <option value="Pulses">Pulses</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <label htmlFor="variety" className="mb-1 block text-sm font-medium">
            Crop variety (optional)
          </label>
          <input
            id="variety"
            name="variety"
            value={form.variety}
            onChange={handleChange}
            placeholder="e.g. Sharbati"
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
          >
            <option value="kg">Kilograms (kg)</option>
            <option value="quintal">Quintal</option>
            <option value="tonne">Tonnes</option>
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>

        <div className="sm:col-span-2">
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="mb-1 block text-sm font-medium">
            Crop description
          </label>
          <textarea
            id="description"
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Describe the crop quality, condition, and other details."
            rows={4}
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
      </div>
    </section>
  )
}

export default CropDetailsForm
