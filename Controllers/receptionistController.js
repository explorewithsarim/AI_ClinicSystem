const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const User = require("../models/User");

// ════════════════════════════════════════════════
//  PATIENT CRUD (Receptionist)
// ════════════════════════════════════════════════

// POST /api/receptionist/patients
const createPatient = async (req, res) => {
  try {
    const { name, age, gender, contact, bloodGroup, medicalHistory } = req.body;

    const patient = await Patient.create({
      name,
      age,
      gender,
      contact,
      bloodGroup,
      medicalHistory,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, message: "Patient registered", data: patient });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/receptionist/patients?search=ali&page=1&limit=10
const getAllPatients = async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";

    const query = {
      isActive: true,
      ...(search && { name: { $regex: search, $options: "i" } }),
    };

    const total    = await Patient.countDocuments(query);
    const patients = await Patient.find(query)
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: patients,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/receptionist/patients/:id
const getPatientById = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id).populate("createdBy", "name role");

    if (!patient || !patient.isActive)
      return res.status(404).json({ success: false, message: "Patient not found" });

    res.status(200).json({ success: true, data: patient });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/receptionist/patients/:id
const updatePatient = async (req, res) => {
  try {
    const { name, age, gender, contact, bloodGroup, medicalHistory } = req.body;

    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { name, age, gender, contact, bloodGroup, medicalHistory },
      { new: true, runValidators: true }
    );

    if (!patient)
      return res.status(404).json({ success: false, message: "Patient not found" });

    res.status(200).json({ success: true, message: "Patient updated", data: patient });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/receptionist/patients/:id  (soft delete)
const deletePatient = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!patient)
      return res.status(404).json({ success: false, message: "Patient not found" });

    res.status(200).json({ success: true, message: "Patient deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ════════════════════════════════════════════════
//  APPOINTMENT MANAGEMENT (Receptionist)
// ════════════════════════════════════════════════

// POST /api/receptionist/appointments
const bookAppointment = async (req, res) => {
  try {
    const { patientId, doctorId, date, timeSlot, reason } = req.body;

    // Check doctor exists and has role "doctor"
    const doctor = await User.findById(doctorId);
    if (!doctor || doctor.role !== "doctor")
      return res.status(400).json({ success: false, message: "Invalid doctor" });

    // Check patient exists
    const patient = await Patient.findById(patientId);
    if (!patient || !patient.isActive)
      return res.status(400).json({ success: false, message: "Patient not found" });

    // Check if doctor already has appointment at same date+timeSlot
    const conflict = await Appointment.findOne({
      doctorId,
      date: new Date(date),
      timeSlot,
      status: { $in: ["pending", "confirmed"] },
    });

    if (conflict)
      return res.status(409).json({ success: false, message: "Doctor already booked at this slot" });

    const appointment = await Appointment.create({
      patientId,
      doctorId,
      bookedBy: req.user._id,
      date,
      timeSlot,
      reason,
    });

    await appointment.populate([
      { path: "patientId", select: "name age gender" },
      { path: "doctorId",  select: "name email" },
    ]);

    res.status(201).json({ success: true, message: "Appointment booked", data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/receptionist/appointments?date=2024-01-15&status=pending&page=1
const getAllAppointments = async (req, res) => {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const status = req.query.status;
    const date   = req.query.date;

    const query = {};
    if (status) query.status = status;
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    }

    const total = await Appointment.countDocuments(query);
    const appointments = await Appointment.find(query)
      .populate("patientId", "name age gender contact")
      .populate("doctorId",  "name email")
      .populate("bookedBy",  "name role")
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: appointments,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ["pending", "confirmed", "completed", "cancelled"];

    if (!allowed.includes(status))
      return res.status(400).json({ success: false, message: "Invalid status" });

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("patientId", "name").populate("doctorId", "name");

    if (!appointment)
      return res.status(404).json({ success: false, message: "Appointment not found" });

    res.status(200).json({ success: true, message: "Status updated", data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/receptionist/appointments/:id  (cancel)
const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status: "cancelled" },
      { new: true }
    );

    if (!appointment)
      return res.status(404).json({ success: false, message: "Appointment not found" });

    res.status(200).json({ success: true, message: "Appointment cancelled" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/receptionist/doctors  (for dropdown when booking)
const getDoctorsList = async (req, res) => {
  try {
    const doctors = await User.find({ role: "doctor", isActive: true }).select("name email");
    res.status(200).json({ success: true, data: doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  // Patient
  createPatient,
  getAllPatients,
  getPatientById,
  updatePatient,
  deletePatient,
  // Appointments
  bookAppointment,
  getAllAppointments,
  updateAppointmentStatus,
  cancelAppointment,
  getDoctorsList,
};