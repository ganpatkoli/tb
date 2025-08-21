const express = require("express");
const {
  createBooking,
  cancelBooking,
  getUserBookings,
  getTripBookings,
  verifyBookingQR
} = require("../controllers/bookingController");
const { protect, adminOnly , checkAgentStatus } = require("../middleware/authMiddleware");
const router = express.Router();

router.post("/", protect, createBooking); // User books a trip
router.get("/my", protect, getUserBookings); // User's booking history
router.get("/trip/:tripId", protect, adminOnly, getTripBookings); // Admin: all bookings for a trip
router.patch("/:bookingId/cancel", protect, cancelBooking);
router.post("/verify-qr", protect, checkAgentStatus, verifyBookingQR);

module.exports = router;
