const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
// import  protect  from "../middleware/authMiddleware.js";
const { Signup, Login, Logout } = require("../Controllers/authController");



router.post("/signup", Signup);
router.post("/login", Login);
router.post("/logout", Logout);
router.get("/profile", verifyToken, (req, res) => {
  res.send({
    message: "Protected route accessed",                             
    user: req.user,
  });
});

router.get(
  "/admin-dashboard",
  verifyToken,
  authorizeRoles("admin"),
  (req, res) => {
    res.send("Welcome Admin");
  }
);
router.get(
  "/doctor-panel",
  verifyToken,
  authorizeRoles("doctor"),
  (req, res) => {
    res.send("Doctor Access");
  }
);

module.exports = router;
