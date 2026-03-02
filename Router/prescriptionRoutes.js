const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  createPrescription,
  generatePrescriptionPDF,
} = require("../Controllers/prescriptionController");

// Doctor creates prescription
router.post(
  "/",
  verifyToken,
  authorizeRoles("doctor"),
  createPrescription
);

// Download PDF
router.get(
  "/:id/pdf",
  verifyToken,
  generatePrescriptionPDF
);

module.exports = router;