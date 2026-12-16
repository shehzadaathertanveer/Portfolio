import { useState } from 'react'
import { contactService } from '../services/contactService'

const initialForm = { name: '', email: '', subject: '', message: '' }

export const useContactForm = () => {
  const [form, setForm] = useState(initialForm)
  const [status, setStatus] = useState({
    submitting: false,
    success: false,
    error: null,
  })

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setStatus({ submitting: true, success: false, error: null })
    try {
      await contactService.send(form)
      setForm(initialForm)
      setStatus({ submitting: false, success: true, error: null })
    } catch (error) {
      setStatus({ submitting: false, success: false, error: error.message })
    }
  }

  return { form, status, handleChange, handleSubmit }
}
