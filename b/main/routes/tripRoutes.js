const express = require('express');
const { createTrip, getAllTrips, getTripById } = require('../controllers/tripController');
const { protect, adminOnly } = require('../middleware/authMiddleware'); // middleware for auth & role (next step)
const router = express.Router();

router.post('/', protect, adminOnly, createTrip);
router.get('/', getAllTrips);
router.get('/:id', getTripById);

module.exports = router;
