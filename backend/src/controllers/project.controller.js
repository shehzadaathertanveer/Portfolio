import { projectService } from '../services/project.service.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'

export const listProjects = async (req, res) => {
  const projects = await projectService.getAll({ featured: req.query.featured })
  res.status(200).json(new ApiResponse(200, projects, 'Projects fetched'))
}

export const getProject = async (req, res) => {
  const project = await projectService.getById(req.params.id)
  if (!project) throw new ApiError(404, 'Project not found')
  res.status(200).json(new ApiResponse(200, project, 'Project fetched'))
}

export const createProject = async (req, res) => {
  const project = await projectService.create(req.body)
  res.status(201).json(new ApiResponse(201, project, 'Project created'))
}

export const updateProject = async (req, res) => {
  const project = await projectService.update(req.params.id, req.body)
  if (!project) throw new ApiError(404, 'Project not found')
  res.status(200).json(new ApiResponse(200, project, 'Project updated'))
}

export const deleteProject = async (req, res) => {
  const project = await projectService.remove(req.params.id)
  if (!project) throw new ApiError(404, 'Project not found')
  res.status(200).json(new ApiResponse(200, project, 'Project deleted'))
}
