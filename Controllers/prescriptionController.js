const Prescription = require("../model/Prescription");
const PDFDocument = require("pdfkit");

exports.createPrescription = async (req, res) => {
  try {
    const { patientId, appointmentId, medicines, instructions, diagnosis } =
      req.body;

    const prescription = await Prescription.create({
      patientId,
      appointmentId,
      doctorId: req.user.id,
      medicines,
      instructions,
      diagnosis,
    });
    if (!prescription) {
      return res.status(404).json({ message: "Prescription not found" });
    }

    res.status(201).send({
      message: "Prescription created",
      prescription,
    });
  } catch (err) {
    res.status(500).send(err);
  }
};

exports.generatePrescriptionPDF = async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate("patientId", "name age gender")
      .populate("doctorId", "name");

    if (!prescription) {
      return res.status(404).send({ message: "Not found" });
    }

    const doc = new PDFDocument();

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=prescription-${prescription._id}.pdf`,
    );
    res.setHeader("Content-Type", "application/pdf");

    doc.pipe(res);

    doc.fontSize(20).text("Clinic Prescription", { align: "center" });
    doc.moveDown();

    doc.fontSize(14).text(`Doctor: ${prescription.doctorId.name}`);
    doc.text(`Patient: ${prescription.patientId.name}`);
    doc.text(`Age: ${prescription.patientId.age}`);
    doc.text(`Diagnosis: ${prescription.diagnosis}`);
    doc.moveDown();

    doc.text("Medicines:");
    prescription.medicines.forEach((med, index) => {
      doc.text(
        `${index + 1}. ${med.name} - ${med.dosage} - ${med.frequency} - ${med.duration}`,
      );
    });

    doc.moveDown();
    doc.text(`Instructions: ${prescription.instructions}`);

    doc.end();
  } catch (err) {
    res.status(500).send(err);
  }
};
