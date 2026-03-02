const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

async function dbCon() {
  try {
    await mongoose.connect(process.env.DB);

    console.log("DATABASE SUCCESSFULLY CONNECTED...!");

  } catch (err) {
    console.log("connection failed", err.message);
  }
}

module.exports = dbCon;