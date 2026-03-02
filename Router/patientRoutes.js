const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  addPatient,
  getPatients,
  updatePatient,
  deletePatient,
} = require("../Controllers/patientController");

router.post(
  "/",
  verifyToken,
  authorizeRoles("admin", "receptionist"),
  addPatient
);

router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "doctor", "receptionist"),
  getPatients
);

router.put(
  "/:id",
  verifyToken,
  authorizeRoles("admin", "receptionist"),
  updatePatient
);

router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("admin"),
  deletePatient
);

module.exports = router;