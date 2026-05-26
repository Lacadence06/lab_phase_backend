import mongoose from "mongoose"

const userSchema = new mongoose.Schema({
  username: String,
  email: String
}, { timestamps: true })

export default mongoose.model("User", userSchema)