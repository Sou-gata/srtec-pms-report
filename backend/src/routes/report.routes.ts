import express from "express";
import { authenticate } from "../middlewares/auth.middleware";
import {
    getTransactionReport,
    getVehicleInfoReport,
    getGateWiseCollectionReport,
    getComputerStatusReport,
    getGateStatusReport,
    getGateUserReport,
    getComputerUserReport,
    getDashboardStats,
    getGateWiseSummaryReport,
    getManualOpenReport,
} from "../controllers/report.controller";

const router = express.Router();

router.get("/transactions", authenticate, getTransactionReport);
router.get("/vehicle-info", authenticate, getVehicleInfoReport);
router.get("/gate-wise-collection", authenticate, getGateWiseCollectionReport);
router.get("/gate-wise-summary", authenticate, getGateWiseSummaryReport);
router.get("/computer-status", authenticate, getComputerStatusReport);
router.get("/manual-opens", authenticate, getManualOpenReport);

router.get("/gate-status", authenticate, getGateStatusReport);
router.get("/gate-user", authenticate, getGateUserReport);
router.get("/computer-user", authenticate, getComputerUserReport);
router.get("/dashboard-stats", authenticate, getDashboardStats);

module.exports = router;
