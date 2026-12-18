import { contactService } from '../services/contact.service.js'
import { sendContactNotification } from '../services/email.service.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'

export const sendMessage = async (req, res) => {
  const { name, email, subject, message } = req.body
  const saved = await contactService.create({ name, email, subject, message })

  // Respond as soon as the message is safely stored. Email delivery happens in
  // the background with strict timeouts so a slow/blocked mail provider can
  // never make the visitor wait or fail their submission.
  void sendContactNotification(saved)
    .then((result) => {
      if (result?.skipped) {
        return contactService.updateEmailStatus(saved._id, 'skipped', result.provider ?? '')
      }
      return contactService.updateEmailStatus(saved._id, 'sent', result?.provider ?? '')
    })
    .catch((error) => {
      console.error('[contact] Failed to send notification email:', error.message)
      return contactService
        .updateEmailStatus(saved._id, 'failed', '', error.message)
        .catch(() => {})
    })

  res.status(201).json(new ApiResponse(201, saved, 'Message sent successfully'))
}

export const listMessages = async (_req, res) => {
  const messages = await contactService.getAll()
  res.status(200).json(new ApiResponse(200, messages, 'Messages fetched'))
}

export const markMessageRead = async (req, res) => {
  const message = await contactService.markAsRead(req.params.id)
  if (!message) throw new ApiError(404, 'Message not found')
  res.status(200).json(new ApiResponse(200, message, 'Message marked as read'))
}

export const deleteMessage = async (req, res) => {
  const message = await contactService.remove(req.params.id)
  if (!message) throw new ApiError(404, 'Message not found')
  res.status(200).json(new ApiResponse(200, message, 'Message deleted'))
}
