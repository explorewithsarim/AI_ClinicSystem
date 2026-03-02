const Patient = require("../model/patientModel");

exports.addPatient = async (req, res) => {
  try {
    const patient = await Patient.create({
      ...req.body,
      createdBy: req.user.id,
    });

    res.status(201).send({
      message: "Patient added successfully",
      patient,
    });
  } catch (err) {
    res.status(500).send({
      message: "Failed to add patient",
      err: err.message,
    });
  }
};

exports.getPatients = async (req, res) => {
  try {
    console.log(req.body);
    const patients = await Patient.find().populate("createdBy", "name role");

    res.send(patients);
  } catch (err) {
    res.status(500).send(err);
  }
};
exports.updatePatient = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.send(patient);
  } catch (err) {
    res.status(500).send(err);
  }
};
exports.deletePatient = async (req, res) => {
  try {
    await Patient.findByIdAndDelete(req.params.id);

    res.send({ message: "Patient deleted" });
  } catch (err) {
    res.status(500).send(err);
  }
};
