const express = require("express");
const router = express.Router();

const {
    getTransactionReport,
    getVehicleInfoReport,
    getGateWiseCollectionReport,
    getComputerStatusReport,
    getGateStatusReport,
    getGateUserReport,
    getComputerUserReport,
    getDashboardStats,
    getGateWiseSummaryReport,
} = require("../controllers/report.controller");

router.get("/transactions", getTransactionReport);
router.get("/vehicle-info", getVehicleInfoReport);
router.get("/gate-wise-collection", getGateWiseCollectionReport);
router.get("/gate-wise-summary", getGateWiseSummaryReport);
router.get("/computer-status", getComputerStatusReport);

router.get("/gate-status", getGateStatusReport);
router.get("/gate-user", getGateUserReport);
router.get("/computer-user", getComputerUserReport);
router.get("/dashboard-stats", getDashboardStats);

module.exports = router;
