const Appointment  = require("../models/Appointment");
const Prescription = require("../models/Prescription");
const Patient      = require("../models/Patient");


const getMyAppointments = async (req, res) => {
  try {
    const { status, date } = req.query;
    const query = { doctorId: req.user._id };

    if (status) query.status = status;
    if (date) {
      const start = new Date(date); start.setHours(0, 0, 0, 0);
      const end   = new Date(date); end.setHours(23, 59, 59, 999);
      query.date  = { $gte: start, $lte: end };
    }

    const appointments = await Appointment.find(query)
      .populate("patientId", "name age gender contact bloodGroup medicalHistory")
      .populate("bookedBy",  "name role")
      .sort({ date: 1, timeSlot: 1 });

    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


const getTodaySchedule = async (req, res) => {
  try {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end   = new Date(); end.setHours(23, 59, 59, 999);

    const appointments = await Appointment.find({
      doctorId: req.user._id,
      date: { $gte: start, $lte: end },
      status: { $in: ["pending", "confirmed"] },
    })
      .populate("patientId", "name age gender contact")
      .sort({ timeSlot: 1 });

    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


const completeAppointment = async (req, res) => {
  try {
    const { notes } = req.body;

    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctorId: req.user._id },
      { status: "completed", notes },
      { new: true }
    ).populate("patientId", "name age");

    if (!appointment)
      return res.status(404).json({ success: false, message: "Appointment not found" });

    res.status(200).json({ success: true, message: "Appointment completed", data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


const getPatientHistory = async (req, res) => {
  try {
    const { patientId } = req.params;

    const patient = await Patient.findById(patientId);
    if (!patient || !patient.isActive)
      return res.status(404).json({ success: false, message: "Patient not found" });

    const appointments = await Appointment.find({ patientId })
      .populate("doctorId", "name")
      .sort({ date: -1 });

    const prescriptions = await Prescription.find({ patientId })
      .populate("doctorId", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        patient,
        appointments,
        prescriptions,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createPrescription = async (req, res) => {
  try {
    const {
      patientId,
      appointmentId,
      medicines,
      diagnosis,
      instructions,
      followUpDate,
    } = req.body;

    // Patient check
    const patient = await Patient.findById(patientId);
    if (!patient || !patient.isActive)
      return res.status(404).json({ success: false, message: "Patient not found" });

    const prescription = await Prescription.create({
      patientId,
      doctorId: req.user._id,
      appointmentId,
      medicines,
      diagnosis,
      instructions,
      followUpDate,
    });

    await prescription.populate([
      { path: "patientId", select: "name age gender" },
      { path: "doctorId",  select: "name email" },
    ]);

    res.status(201).json({ success: true, message: "Prescription created", data: prescription });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


const getMyPrescriptions = async (req, res) => {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const query  = { doctorId: req.user._id };

    if (req.query.patientId) query.patientId = req.query.patientId;

    const total = await Prescription.countDocuments(query);
    const prescriptions = await Prescription.find(query)
      .populate("patientId", "name age gender")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: prescriptions,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getPrescriptionById = async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate("patientId", "name age gender contact bloodGroup")
      .populate("doctorId",  "name email");

    if (!prescription)
      return res.status(404).json({ success: false, message: "Prescription not found" });

    res.status(200).json({ success: true, data: prescription });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updatePrescription = async (req, res) => {
  try {
    const { medicines, diagnosis, instructions, followUpDate } = req.body;

    const prescription = await Prescription.findOneAndUpdate(
      { _id: req.params.id, doctorId: req.user._id }, // sirf apni update kar sakta
      { medicines, diagnosis, instructions, followUpDate },
      { new: true, runValidators: true }
    ).populate("patientId", "name age");

    if (!prescription)
      return res.status(404).json({ success: false, message: "Prescription not found or unauthorized" });

    res.status(200).json({ success: true, message: "Prescription updated", data: prescription });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


const getDoctorStats = async (req, res) => {
  try {
    const doctorId = req.user._id;

    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end   = new Date(); end.setHours(23, 59, 59, 999);

    const [
      totalAppointments,
      todayAppointments,
      completedAppointments,
      totalPrescriptions,
    ] = await Promise.all([
      Appointment.countDocuments({ doctorId }),
      Appointment.countDocuments({ doctorId, date: { $gte: start, $lte: end } }),
      Appointment.countDocuments({ doctorId, status: "completed" }),
      Prescription.countDocuments({ doctorId }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalAppointments,
        todayAppointments,
        completedAppointments,
        totalPrescriptions,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getMyAppointments,
  getTodaySchedule,
  completeAppointment,
  getPatientHistory,
  createPrescription,
  getMyPrescriptions,
  getPrescriptionById,
  updatePrescription,
  getDoctorStats,
};