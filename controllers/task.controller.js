import Task from "../models/Task.js"

export const NewTask = async (req, res) => {
  try {
    const { title, userId } = req.body

    const task = await Task.create({
      title,
      userId
    })

    res.status(201).json(task)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const GetTasks = async (req, res) => {
  try {
    const tasks = await Task.find().populate("userId")

    res.status(200).json(tasks)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const UpdateTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    )
    res.status(200).json(task)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const DeleteTask = async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id)
    res.status(200).json({ message: "Task deleted" })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}