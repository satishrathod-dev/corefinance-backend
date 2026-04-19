const router = require("express").Router();
const { body } = require("express-validator");
const userController = require("../controllers/user.controller");
const { verifyAccessToken } = require("../middlewares/auth.middleware");

// ─── Public routes ───────────────────────────────────────────
router.post(
  "/register",
  [
    body("email").isEmail().withMessage("Please enter a valid email"),
    body("fullname.firstName")
      .isLength({ min: 3 })
      .withMessage("First name should be at least 3 characters"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password should be at least 6 characters"),
  ],
  userController.registerUser
);

router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Please enter a valid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password should be at least 6 characters"),
  ],
  userController.loginUser
);

// ─── Auth token routes ──────────────────────────────────────
router.post("/auth/refresh", userController.refreshToken);
router.post("/auth/logout", userController.logoutUser);

// ─── Protected routes ────────────────────────────────────────
router.get("/auth/me", verifyAccessToken, userController.getMe);

module.exports = router;
