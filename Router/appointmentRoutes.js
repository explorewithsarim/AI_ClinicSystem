const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  bookAppointment,
  getDoctorAppointments,
  updateStatus,
} = require("../Controllers/appointmentController");

// Receptionist/Admin books
router.post(
  "/",
  verifyToken,
  authorizeRoles("admin", "receptionist"),
  bookAppointment
);

// Doctor views schedule
router.get(
  "/doctor",
  verifyToken,
  authorizeRoles("doctor"),
  getDoctorAppointments
);

// Doctor updates status
router.put(
  "/:id",
  verifyToken,
  authorizeRoles("doctor"),
  updateStatus
);

module.exports = router;