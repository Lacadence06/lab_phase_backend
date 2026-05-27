import Task from "../models/Task.js"
import mongoose from "mongoose"

// Helper : vérifie qu'un user est le propriétaire d'une tâche.
// On gère le cas où createdBy/userId est soit un ObjectId, soit un document populé.
const extractId = (ref) => {
  if (!ref) return null
  if (typeof ref === "string") return ref
  // Document Mongoose populé OU objet brut { _id, ... }
  if (ref._id) return ref._id.toString()
  // ObjectId Mongoose direct
  if (typeof ref.toString === "function") return ref.toString()
  return null
}

const isOwner = (task, userId) => {
  const ownerId = extractId(task.createdBy) || extractId(task.userId)
  if (!ownerId || !userId) return false
  return ownerId === userId.toString()
}

// =========================================================
//  POST /api/tasks  -> créer une nouvelle tâche
// =========================================================
export const NewTask = async (req, res) => {
  try {
    const { title, description, dueDate, private: isPrivate } = req.body

    const task = await Task.create({
      title,
      description: description || "",
      dueDate: dueDate || null,
      private: !!isPrivate,
      completed: false,
      createdBy: req.user._id,
      userId: req.user._id // rétrocompatibilité
    })

    const populated = await Task.findById(task._id).populate(
      "createdBy",
      "username email"
    )
    res.status(201).json(populated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// =========================================================
//  GET /api/tasks
//  -> retourne toutes les tâches publiques + tâches privées du user connecté
// =========================================================
export const GetTasks = async (req, res) => {
  try {
    const userId = req.user._id

    const tasks = await Task.find({
      $or: [
        { private: false },
        { private: { $exists: false } }, // anciennes tâches sans champ private
        { createdBy: userId },
        { userId: userId }
      ]
    })
      .populate("createdBy", "username email")
      .populate("userId", "username email")
      .sort({ createdAt: -1 })

    res.status(200).json(tasks)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// =========================================================
//  GET /api/tasks/:id  -> détails d'une tâche
// =========================================================
export const GetOneTask = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "ID invalide" })
    }

    const task = await Task.findById(req.params.id)
      .populate("createdBy", "username email")
      .populate("userId", "username email")

    if (!task) {
      return res.status(404).json({ message: "Tâche introuvable" })
    }

    // Visibilité : si privée, seul le créateur peut la voir
    if (task.private && !isOwner(task, req.user._id)) {
      return res.status(403).json({ message: "Accès refusé" })
    }

    res.status(200).json(task)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// =========================================================
//  PUT /api/tasks/:id  -> mise à jour complète (seul le créateur)
// =========================================================
export const UpdateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ message: "Tâche introuvable" })

    if (!isOwner(task, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Seul le créateur peut modifier cette tâche" })
    }

    const { title, description, dueDate, completed, private: isPrivate } = req.body

    if (title !== undefined) task.title = title
    if (description !== undefined) task.description = description
    if (dueDate !== undefined) task.dueDate = dueDate
    if (completed !== undefined) task.completed = completed
    if (isPrivate !== undefined) task.private = isPrivate

    await task.save()
    const updated = await Task.findById(task._id).populate(
      "createdBy",
      "username email"
    )
    res.status(200).json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// =========================================================
//  DELETE /api/tasks/:id  -> suppression (seul le créateur)
// =========================================================
export const DeleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ message: "Tâche introuvable" })

    if (!isOwner(task, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Seul le créateur peut supprimer cette tâche" })
    }

    await task.deleteOne()
    res.status(200).json({ message: "Tâche supprimée" })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// =========================================================
//  PATCH /api/tasks/:id/completed  -> bascule completed
// =========================================================
export const ToggleCompleted = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ message: "Tâche introuvable" })

    if (!isOwner(task, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Seul le créateur peut modifier le statut" })
    }

    if (typeof req.body.completed === "boolean") {
      task.completed = req.body.completed
    } else {
      task.completed = !task.completed
    }

    await task.save()
    const updated = await Task.findById(task._id).populate(
      "createdBy",
      "username email"
    )
    res.status(200).json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// =========================================================
//  PATCH /api/tasks/:id/private  -> bascule visibilité
// =========================================================
export const TogglePrivate = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ message: "Tâche introuvable" })

    if (!isOwner(task, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Seul le créateur peut modifier la visibilité" })
    }

    if (typeof req.body.private === "boolean") {
      task.private = req.body.private
    } else {
      task.private = !task.private
    }

    await task.save()
    const updated = await Task.findById(task._id).populate(
      "createdBy",
      "username email"
    )
    res.status(200).json(updated)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
