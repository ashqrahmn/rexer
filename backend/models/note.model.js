const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const noteSchema = new Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  tags: { type: [String], default: [] },
  bgColor: { type: String, default: "#FFFFFF" },
  isPinned: { type: Boolean, default: false },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  createdOn: { type: Date, default: Date.now },
});

noteSchema.index({ userId: 1, isPinned: -1, createdOn: -1, _id: -1 });

module.exports = mongoose.model("Note", noteSchema);