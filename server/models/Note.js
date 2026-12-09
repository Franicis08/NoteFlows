import mongoose from "mongoose";
const noteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    content: { type: String, required: true },
    images: [{ url: String, publicId: String }],
  },
  { timestamps: true },
);
export default mongoose.model("Note", noteSchema);
