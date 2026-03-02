const mongoose = require("mongoose");
const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: {
      type: String,
      enum: ["admin", "doctor", "receptionist", "patient"],
    },
    subscriptionPlan: {
      type: String,
      default: "free",
    },
  },
  { timestamps: true },
);

const User = mongoose.model("finalusers", userSchema);
module.exports = User;
