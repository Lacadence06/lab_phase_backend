import express from "express"
import dotenv from "dotenv"
import cors from "cors"
import routes from "./routes/routes.js"
import connectDB from "./config/db.js"
import { notFound, errorHandler } from "./middlewares/error.js"

dotenv.config()

const app = express()

// Middlewares globaux
app.use(cors())
app.use(express.json())

// Connexion base de données
connectDB()

// Routes principales
app.use("/api", routes)

// Gestion des erreurs
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
