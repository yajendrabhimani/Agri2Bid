// src/components/BackButton.jsx

import { useNavigate } from 'react-router-dom'
import { FaArrowLeft } from 'react-icons/fa'

const BackButton = () => {
  const navigate = useNavigate()

  return (
    <button
      onClick={() => navigate(-1)}
      className="inline-flex items-center gap-2 rounded-full border border-[#145c14] px-4 py-2 text-[#2c5f41] transition hover:bg-[#076607] hover:text-white"
    >
      <FaArrowLeft size={14} />
      Back
    </button>
  )
}

export default BackButton