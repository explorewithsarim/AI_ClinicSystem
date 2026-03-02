const express = require("express");
const cors = require("cors");
const Db = require("./Db/dbconnection");
const patientRoutes = require("./Router/patientRoutes.js");
const authRoute = require("./Router/authRouter");
const appointmentRoutes = require("./Router/appointmentRoutes");
const prescriptionRoutes = require("./Router/prescriptionRoutes");

require("dotenv").config();
const cookieParser = require("cookie-parser");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

Db();

app.get("/sar", (req, res) => {
  res.send("Sorry! page is not found");
});

app.use("/api/auth", authRoute);
app.use("/api/patients", patientRoutes); // route consistent karo
app.use("/api/appointments", appointmentRoutes);
app.use("/api/prescriptions", prescriptionRoutes);

app.listen(PORT, () => {
  console.log(`server is running on port : ${PORT}`);
});
