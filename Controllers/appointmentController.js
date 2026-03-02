const Appointment = require("../model/Appointment");

exports.bookAppointment = async (req, res) => {
  try {
    const { patientId, doctorId, date } = req.body;

    if (!patientId || !doctorId || !date) {
      return res.status(400).send({
        message: "All fields required",
      });
    }

    const appointment = await Appointment.create({
      patientId,
      doctorId,
      date,
    });

    res.status(201).send({
      message: "Appointment booked",
      appointment,
    });
  } catch (err) {
    res.status(500).send({
      message: "Booking failed",
      err: err.message,
    });
  }
};
exports.getDoctorAppointments = async (req, res) => {
  try {
    const doctorId = req.user.id;

    const appointments = await Appointment.find({
      doctorId,
    })
      .populate("patientId", "name age gender")
      .populate("doctorId", "name");

    res.send(appointments);
  } catch (err) {
    res.status(500).send(err);
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    res.send({
      message: "Status updated",
      appointment,
    });
  } catch (err) {
    res.status(500).send(err);
  }
};