import express from "express"
import { body } from "express-validator"
import { validate } from "../middlewares/validate.js"

import {
  NewUser,
  GetUsers,
  GetOneUser,
  DeleteUser
} from "../controllers/user.controller.js"

import {
  NewTask,
  GetTasks,
  UpdateTask,
  DeleteTask
} from "../controllers/task.controller.js"

const routes = express.Router()

// USERS
routes.post(
  "/users",
  [
    body("username").notEmpty().withMessage("Username requis"),
    body("email").isEmail().withMessage("Email invalide")
  ],
  validate,
  NewUser
)

routes.get("/users", GetUsers)
routes.get("/users/:id", GetOneUser)
routes.delete("/users/:id", DeleteUser)
// TASKS
routes.post(
  "/tasks",
  [
    body("title").notEmpty().withMessage("Title requis"),
    body("userId").notEmpty().withMessage("userId requis")
  ],
  validate,
  NewTask
)

routes.get("/tasks", GetTasks)
routes.patch("/tasks/:id", UpdateTask)
routes.delete("/tasks/:id", DeleteTask)

export default routes