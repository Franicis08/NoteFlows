import Note from "../models/Note.js";
import cloudinary from "../config/cloudinary.js";

function uploadBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "noteflow/notes", resource_type: "image" },
      (error, result) => (error ? reject(error) : resolve(result)),
    );
    stream.end(buffer);
  });
}
export async function listNotes(req, res) {
  const notes = await Note.find({ user: req.user._id }).sort({ updatedAt: -1 });
  res.json({ notes });
}
export async function getNote(req, res) {
  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) return res.status(404).json({ message: "Note not found." });
  res.json({ note });
}
export async function createNote(req, res) {
  const { title, content } = req.body;
  if (!title?.trim() || !content?.trim())
    return res.status(400).json({ message: "Title and content are required." });
  const images = [];
  for (const file of req.files || []) {
    const uploaded = await uploadBuffer(file.buffer);
    images.push({ url: uploaded.secure_url, publicId: uploaded.public_id });
  }
  const note = await Note.create({
    user: req.user._id,
    title: title.trim(),
    content: content.trim(),
    images,
  });
  res.status(201).json({ note });
}
export async function updateNote(req, res) {
  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) return res.status(404).json({ message: "Note not found." });
  if (req.body.title !== undefined) note.title = req.body.title.trim();
  if (req.body.content !== undefined) note.content = req.body.content.trim();
  let removeIds = req.body.removeImageIds || [];
  if (typeof removeIds === "string") {
    try {
      removeIds = JSON.parse(removeIds);
    } catch {
      removeIds = [removeIds];
    }
  }
  if (!Array.isArray(removeIds)) removeIds = [removeIds];
  if (removeIds.length) {
    for (const img of note.images.filter((image) =>
      removeIds.includes(image.publicId),
    )) {
      if (img.publicId) await cloudinary.uploader.destroy(img.publicId);
    }
    note.images = note.images.filter(
      (image) => !removeIds.includes(image.publicId),
    );
  }
  for (const file of req.files || []) {
    const uploaded = await uploadBuffer(file.buffer);
    note.images.push({
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
    });
  }
  if (note.images.length > 5)
    return res
      .status(400)
      .json({ message: "A note can have at most 5 images." });
  await note.save();
  res.json({ note });
}
export async function deleteNote(req, res) {
  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) return res.status(404).json({ message: "Note not found." });
  for (const img of note.images)
    if (img.publicId) await cloudinary.uploader.destroy(img.publicId);
  await note.deleteOne();
  res.json({ message: "Note deleted." });
}
