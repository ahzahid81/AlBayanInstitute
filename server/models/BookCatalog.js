const mongoose = require("mongoose");
const { BOOKS, DELIVERY } = require("../config/orderCatalog");

// The books sold on the /order page and the delivery charges. One document
// holds the whole list. It starts from the list in config/orderCatalog.js and
// is then managed by the admin (Book Orders > Books and Prices).
const bookSchema = new mongoose.Schema({
  code: { type: String, required: true },
  title: { type: String, required: true, trim: true },
  titleEn: { type: String, default: "", trim: true },
  shortBn: { type: String, default: "", trim: true },
  shortEn: { type: String, default: "", trim: true },
  cover: { type: String, default: "" },
  full: { type: Number, required: true, min: 0 },
  d20: { type: Number, required: true, min: 0 },
  d30: { type: Number, required: true, min: 0 },
  active: { type: Boolean, default: true },
});

const bookCatalogSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    books: [bookSchema],
    delivery: [{ _id: false, value: { type: String, required: true }, fee: { type: Number, required: true, min: 0 } }],
  },
  { timestamps: true }
);

bookCatalogSchema.statics.getCatalog = async function () {
  const found = await this.findOne({ key: "main" });
  if (found) return found;
  try {
    return await this.create({ key: "main", books: BOOKS, delivery: DELIVERY });
  } catch (error) {
    // Two first visits at once: the other one made it.
    if (error.code === 11000) return this.findOne({ key: "main" });
    throw error;
  }
};

module.exports = mongoose.model("BookCatalog", bookCatalogSchema);
