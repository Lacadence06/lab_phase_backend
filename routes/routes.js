import express from "express"
import { body } from "express-validator"
import { validate } from "../middlewares/validate.js"
import { protect } from "../middlewares/auth.js"

import {
  // Auth
  Register,
  Login,
  Me,
  // CRUD users (rétrocompatibilité)
  NewUser,
  GetUsers,
  GetOneUser,
  DeleteUser
} from "../controllers/user.controller.js"

import {
  NewTask,
  GetTasks,
  GetOneTask,
  UpdateTask,
  DeleteTask,
  ToggleCompleted,
  TogglePrivate
} from "../controllers/task.controller.js"

const routes = express.Router()

// =========================================================
//  AUTH
// =========================================================
routes.post(
  "/register",
  [
    body("username").trim().isLength({ min: 3 }).withMessage("Username (min 3 caractères) requis"),
    body("email").isEmail().withMessage("Email invalide"),
    body("password").isLength({ min: 6 }).withMessage("Mot de passe (min 6 caractères) requis")
  ],
  validate,
  Register
)

routes.post(
  "/login",
  [
    body("password").notEmpty().withMessage("Mot de passe requis"),
    body().custom((value) => {
      if (!value.email && !value.username) {
        throw new Error("Email ou username requis")
      }
      return true
    })
  ],
  validate,
  Login
)

routes.get("/me", protect, Me)

// =========================================================
//  USERS (CRUD existant conservé)
// =========================================================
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

// =========================================================
//  TASKS (toutes protégées par JWT)
// =========================================================
routes.post(
  "/tasks",
  protect,
  [
    body("title").trim().notEmpty().withMessage("Title requis"),
    body("dueDate").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Date invalide"),
    body("private").optional().isBoolean().withMessage("private doit être un booléen")
  ],
  validate,
  NewTask
)

routes.get("/tasks", protect, GetTasks)
routes.get("/tasks/:id", protect, GetOneTask)
routes.put("/tasks/:id", protect, UpdateTask)
routes.delete("/tasks/:id", protect, DeleteTask)
routes.patch("/tasks/:id/completed", protect, ToggleCompleted)
routes.patch("/tasks/:id/private", protect, TogglePrivate)

export default routes
