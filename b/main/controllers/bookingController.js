const Booking = require("../models/Booking");
const Trip = require("../models/Trip");
const crypto = require("crypto");
const qrcode = require("qrcode");
const { sendNotification } = require("./notificationController");

// Create new booking with QR generation and seat availability check
exports.createBooking = async (req, res) => {
  try {
    const { tripId, seatsBooked, pricePaid } = req.body;

    // Trip exists check
    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ message: "Trip not found" });

    // Seats availability check
    if (trip.availableSeats < seatsBooked) {
      return res
        .status(400)
        .json({ message: "Not enough seats available for booking" });
    }

    // Generate unique QR code data & expiry (trip start time)
    const qrCodeData = crypto.randomUUID() + "-" + Date.now();
    const qrCodeExpiresAt = trip.startDate;

    // Reduce available seats on trip immediately
    trip.availableSeats -= seatsBooked;
    await trip.save();

    // Create booking document
    const booking = new Booking({
      tripId,
      userId: req.user.id,
      qrCodeData,
      qrCodeExpiresAt,
      seatsBooked,
      pricePaid,
      paymentStatus: "pending", // Default initially pending, update post payment
      status: "active",
    });
    await booking.save();

    // Generate QR code image for frontend display
    const qrImage = await qrcode.toDataURL(qrCodeData);

    res.status(201).json({
      message: "Booking successful",
      booking,
      qrImage,
    });
  } catch (error) {
    console.error("Create booking error:", error);
    res.status(500).json({ message: "Server error creating booking" });
  }
};

// Get all bookings for logged-in user
exports.getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user.id }).populate(
      "tripId"
    );
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
};

// Get all bookings for a particular trip (agent/admin route)
exports.getTripBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ tripId: req.params.tripId }).populate(
      "userId",
      "name email"
    );
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch trip bookings" });
  }
};

// Cancel booking with authorization and seat restore
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId).populate(
      "tripId"
    );
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    // Authorization: Only booking owner or admin/superadmin can cancel
    if (
      booking.userId.toString() !== req.user.id &&
      req.user.role !== "admin" &&
      req.user.role !== "superadmin"
    )
      return res.status(403).json({ message: "Not authorized to cancel" });

    // Already cancelled?
    if (booking.status === "cancelled")
      return res.status(400).json({ message: "Booking already cancelled" });

    // Restore seats to trip availability
    const trip = await Trip.findById(booking.tripId._id);
    trip.availableSeats += booking.seatsBooked;
    await trip.save();

    // Update booking status
    booking.status = "cancelled";
    booking.paymentStatus = "cancelled";
    await booking.save();

    // Notify user & trip agent
    await sendNotification(
      booking.userId,
      "Booking Cancelled",
      `Your booking for trip "${trip.title}" has been cancelled.`,
      `/booking/${booking._id}`
    );
    await sendNotification(
      trip.agentId,
      "Booking Cancelled",
      `A booking for your trip "${trip.title}" was cancelled.`,
      `/trip/${trip._id}`
    );

    // Optional: Trigger refund workflow here

    res.json({ message: "Booking cancelled successfully", booking });
  } catch (error) {
    console.error("Cancel booking error:", error);
    res.status(500).json({ message: "Server error cancelling booking" });
  }
};

exports.verifyBookingQR = async (req, res) => {
  try {
    const { qrCode } = req.body; // Scanned QR value

    const booking = await Booking.findOne({ qrCodeData: qrCode })
      .populate("tripId")
      .populate("userId", "name email");

    if (!booking) return res.status(404).json({ message: "Invalid QR code." });

    // Already verified?
    if (booking.qrCodeVerified)
      return res.status(400).json({ message: "QR already used." });

    // Expired QR (ensure current time <= expiry)
    if (new Date() > booking.qrCodeExpiresAt)
      return res.status(400).json({ message: "QR code expired." });

    // Optionally, check paymentStatus or booking status here
    if (booking.paymentStatus !== "completed" || booking.status !== "active")
      return res.status(400).json({ message: "Booking not active or unpaid." });

    // Success: Mark as verified (QR can never be used again)
    booking.qrCodeVerified = true;
    await booking.save();

    // (Optional) Notify user/agent about check-in

    res.json({
      message: "Check-in verified! (Booking validated and QR expired)",
      bookingId: booking._id,
      trip: booking.tripId,
      user: booking.userId,
    });
  } catch (error) {
    console.error("QR Verification error:", error);
    res.status(500).json({ message: "Server error during verification." });
  }
};
