import { settingService } from '../services/setting.service.js'
import { ApiResponse } from '../utils/ApiResponse.js'

export const getSettings = async (_req, res) => {
  const settings = await settingService.getSettings()
  res.status(200).json(new ApiResponse(200, settings, 'Settings fetched'))
}

export const updateSettings = async (req, res) => {
  const settings = await settingService.updateSettings({ catName: req.body.catName.trim() })
  res.status(200).json(new ApiResponse(200, settings, 'Settings updated'))
}
