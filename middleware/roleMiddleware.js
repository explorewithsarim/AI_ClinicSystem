const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      const userRole = req.user.role;

      if (!allowedRoles.includes(userRole)) {
        return res.status(403).send({
          message: "Access denied: insufficient permissions",
        });
      }

      next();
    } catch (err) {
      res.status(500).send({
        message: "Role authorization failed",
      });
    }
  };
};

module.exports = authorizeRoles;