const Trip = require("../models/Trip");

// Create a new trip
exports.createTrip = async (req, res) => {
  try {
    const {
      title,
      description,
      route,
      inclusions,
      pricePerPerson,
      startDate,
      endDate,
      availableSeats,
      totalSeats,
      images,
      status,
    } = req.body;

    // Validation basic check (optional, add further validation as needed)
    if (
      !title ||
      !route ||
      !pricePerPerson ||
      !startDate ||
      !endDate ||
      !totalSeats
    ) {
      return res.status(400).json({
        message:
          "Required fields missing: title, route, pricePerPerson, startDate, endDate, totalSeats",
      });
    }

    const newTrip = new Trip({
      agentId: req.user.id, // authenticated user id from middleware
      title,
      description,
      route,
      inclusions,
      pricePerPerson,
      startDate,
      endDate,
      availableSeats: availableSeats ?? totalSeats, // default availableSeats = totalSeats if not provided
      totalSeats,
      images,
      status: status || "draft", // default draft if not provided
    });

    await newTrip.save();

    return res.status(201).json({
      message: "Trip created successfully",
      trip: newTrip,
    });
  } catch (err) {
    console.error("Trip creation failed:", err);
    return res.status(500).json({
      message: "Trip creation failed",
      error: err.message,
    });
  }
};

// Get all published trips
exports.getAllTrips = async (req, res) => {
  try {
    const trips = await Trip.find({ status: "published" }).populate(
      "agentId",
      "name email"
    );

    if (!trips.length) {
      return res.status(404).json({
        message: "No published trips found",
      });
    }

    return res.status(200).json({
      message: "Published trips fetched successfully",
      trips,
    });
  } catch (err) {
    console.error("Fetch trips failed:", err);
    return res.status(500).json({
      message: "Failed to fetch trips",
      error: err.message,
    });
  }
};

// Get trip by ID with language support for title and description
exports.getTripById = async (req, res) => {
  try {
    const lang = req.user?.preferredLanguage || req.query.lang || "en";

    const trip = await Trip.findById(req.params.id).populate(
      "agentId",
      "name email"
    );

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // Transform response to send localized title & description
    const response = trip.toObject();
    response.title = trip.title[lang] || trip.title["en"] || "";
    response.description =
      trip.description[lang] || trip.description["en"] || "";

    return res.status(200).json({
      message: "Trip fetched successfully",
      trip: response,
    });
  } catch (err) {
    console.error("Fetch trip failed:", err);
    return res.status(500).json({
      message: "Failed to fetch trip",
      error: err.message,
    });
  }
};

// exports.getTripById = async (req, res) => {
//   try {
//     const trip = await Trip.findById(req.params.id).populate('agentId', 'name email');
//     if (!trip) return res.status(404).json({ message: 'Trip not found' });
//     res.json(trip);
//   } catch (err) {
//     res.status(500).json({ message: 'Failed to fetch trip', error: err.message });
//   }
// };
