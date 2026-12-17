const mongoose = require("mongoose");

const COURSE_TYPES = ["one_time", "monthly", "yearly"];

const FEE_TYPES = ["course_fee_only", "admission_fee", "monthly_fee"];

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    instructor: {
      type: String,
      required: true,
      trim: true,
    },

    courseType: {
      type: String,
      enum: COURSE_TYPES,
      required: true,
    },

    feeType: {
      type: String,
      enum: FEE_TYPES,
      required: true,
    },

    thumbnail: {
      type: String,
      default: "",
    },

    // Free text, e.g. "6 months", "1 year", "12 classes"
    duration: {
      type: String,
      default: "",
      trim: true,
    },

    feeAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Course = mongoose.model("Course", courseSchema);

Course.COURSE_TYPES = COURSE_TYPES;
Course.FEE_TYPES = FEE_TYPES;

module.exports = Course;
