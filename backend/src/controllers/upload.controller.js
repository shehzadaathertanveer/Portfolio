import { uploadImagesToCloudinary } from '../services/upload.service.js'
import { ApiResponse } from '../utils/ApiResponse.js'

export const uploadProjectImages = async (req, res) => {
  const urls = await uploadImagesToCloudinary(req.files)
  res.status(201).json(new ApiResponse(201, { urls }, `${urls.length} image${urls.length === 1 ? '' : 's'} uploaded`))
}
