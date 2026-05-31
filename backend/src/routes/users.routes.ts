import express from "express";
import {
    loginUser,
    getAllusers,
    logoutUser,
    verifyUser,
} from "../controllers/user.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = express.Router();

router.post("/login", loginUser);
router.get("/allusers", authenticate, getAllusers);
router.post("/logout", logoutUser);
router.get("/verify", verifyUser);

module.exports = router;
