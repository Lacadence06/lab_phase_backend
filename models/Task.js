import mongoose from "mongoose"

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    dueDate: {
      type: Date,
      default: null
    },
    completed: {
      type: Boolean,
      default: false
    },
    private: {
      type: Boolean,
      default: false
    },
    // Nouveau champ recommandé pour le créateur
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    // Conservé pour rétrocompatibilité avec l'ancien code
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
)

// Virtual "status" calculé : "en cours" ou "terminé"
taskSchema.virtual("status").get(function () {
  return this.completed ? "terminé" : "en cours"
})

// Inclure les virtuals lors de la sérialisation JSON
taskSchema.set("toJSON", { virtuals: true })
taskSchema.set("toObject", { virtuals: true })

// Synchronisation automatique createdBy <-> userId (rétrocompatibilité)
// Mongoose 9: pas de paramètre `next`.
taskSchema.pre("save", function () {
  if (this.createdBy && !this.userId) this.userId = this.createdBy
  if (this.userId && !this.createdBy) this.createdBy = this.userId
})

export default mongoose.model("Task", taskSchema)
