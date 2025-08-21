const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    agentId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    route: { from: String, to: String, stops: [String] },
    inclusions: [String],
    pricePerPerson: Number,
    startDate: Date,
    endDate: Date,
    availableSeats: Number,
    totalSeats: Number,
    images: [String],
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    title: {
      en: String,
      hi: String,
      es: String,
    },
    description: {
      en: String,
      hi: String,
      es: String,
    },
    // ---- Location field (GeoJSON Point) ----
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: {
        type: [Number], // Order: [longitude, latitude]
        required: true,
      },
    },
  },
  { timestamps: true }
);

// Make sure to create a 2dsphere index for geo-queries
tripSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Trip", tripSchema);
