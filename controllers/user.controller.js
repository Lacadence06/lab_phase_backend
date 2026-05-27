import User from "../models/User.js"
import jwt from "jsonwebtoken"

// Génère un token JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || "7d"
  })
}

// =========================================================
//  AUTHENTIFICATION
// =========================================================

// POST /api/register
export const Register = async (req, res) => {
  try {
    const { username, email, password } = req.body

    const existing = await User.findOne({ $or: [{ email }, { username }] })
    if (existing) {
      return res
        .status(400)
        .json({ message: "Email ou nom d'utilisateur déjà utilisé" })
    }

    const user = await User.create({ username, email, password })

    return res.status(201).json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      },
      token: generateToken(user._id)
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// POST /api/login
// Accepte email + password OU username + password
export const Login = async (req, res) => {
  try {
    const { email, username, password } = req.body

    if (!password || (!email && !username)) {
      return res
        .status(400)
        .json({ message: "Identifiants (email ou username) et mot de passe requis" })
    }

    const query = email ? { email } : { username }
    const user = await User.findOne(query).select("+password")

    if (!user) {
      return res.status(401).json({ message: "Identifiants invalides" })
    }

    const isMatch = await user.matchPassword(password)
    if (!isMatch) {
      return res.status(401).json({ message: "Identifiants invalides" })
    }

    return res.status(200).json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      },
      token: generateToken(user._id)
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET /api/me
export const Me = async (req, res) => {
  try {
    return res.status(200).json({
      id: req.user._id,
      username: req.user.username,
      email: req.user.email
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// =========================================================
//  CRUD USERS (conservé pour rétrocompatibilité)
// =========================================================

export const NewUser = async (req, res) => {
  try {
    const user = await User.create(req.body)
    res.status(201).json(user)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const GetUsers = async (req, res) => {
  try {
    const users = await User.find()
    res.status(200).json(users)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const GetOneUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
    res.status(200).json(user)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const DeleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id)
    res.status(200).json({ message: "User deleted" })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
