const express = require("express");
const router = express.Router();

const { loginUser, getAllusers, logoutUser, verifyUser } = require("../controllers/user.controller");

router.post("/login", loginUser);
router.get("/allusers", getAllusers);
router.post("/logout", logoutUser);
router.get("/verify", verifyUser);

module.exports = router;
