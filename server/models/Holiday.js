const mongoose = require("mongoose");

// A day or a run of days without class. Dates are Bangladesh calendar days
// ("YYYY-MM-DD"), both included. No batches chosen means the whole institute.
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const holidaySchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Please write the holiday's name."], trim: true, maxlength: 120 },
    from: { type: String, required: [true, "Please choose the first day."], match: [DAY, "The first day is not a valid date."] },
    to: { type: String, required: [true, "Please choose the last day."], match: [DAY, "The last day is not a valid date."], index: true },
    batches: [{ type: mongoose.Schema.Types.ObjectId, ref: "Batch" }],
    note: { type: String, default: "", trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Holiday", holidaySchema);
