
import DatePicker from 'react-datepicker'
import { CalendarDays, Clock } from 'lucide-react'
import 'react-datepicker/dist/react-datepicker.css'

const AuctionSchedule = ({ form, onDateChange, onTimeChange, minDate, maxDate }) => {
  const selectedTime = (() => {
    if (!form.auctionEndTime) {
      return null
    }

    const [hours, minutes] = form.auctionEndTime.split(':')
    const date = new Date()
    date.setHours(Number(hours), Number(minutes), 0, 0)
    return date
  })()

  const selectedDate = form.auctionEndDate ? new Date(`${form.auctionEndDate}T12:00:00`) : null

  return (
    <section className="space-y-4">
      <h2 className="font-semibold !text-slate-800">
        Auction schedule
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Auction end date
          </label>

          <div className="relative">
            <DatePicker
              selected={selectedDate}
              onChange={onDateChange}
              minDate={minDate}
              maxDate={maxDate}
              dateFormat="dd/MM/yyyy"
              placeholderText="Select auction end date"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-3 pr-10"
              calendarClassName="agri-calendar"
              required
              showPopperArrow={false}
            />

            <CalendarDays
              size={20}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-green-800"
            />
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Choose a date within the next 15 days.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Auction end time
          </label>

          <div className="relative">
            <DatePicker
              selected={selectedTime}
              onChange={onTimeChange}
              showTimeSelect
              showTimeSelectOnly
              timeIntervals={15}
              timeCaption="End time"
              dateFormat="h:mm aa"
              placeholderText="Select auction end time"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-3 pr-10"
              calendarClassName="agri-time-picker"
              required
              showPopperArrow={false}
            />

            <Clock
              size={20}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-green-800"
            />
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Choose when bidding should end.
          </p>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        The selected end date and time must be in the future.
      </p>
    </section>
  )
}

export default AuctionSchedule
