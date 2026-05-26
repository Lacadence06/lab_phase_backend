import express from "express"
import dotenv from "dotenv"
import routes from "./routes/routes.js"
import connectDB from "./config/db.js"
import { notFound, errorHandler } from "./middlewares/error.js"

dotenv.config()

const app = express()

app.use(express.json())

connectDB()

app.use("/api", routes)
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})


