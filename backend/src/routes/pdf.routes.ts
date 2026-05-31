import express from "express";
import {
    generateTransactionPdf,
    generateTransactionInfoPdf,
    generateVehicleInfoPdf,
    generateGateWiseCollectionPdf,
    generateManualOpenPdf,
    generateComputerUserPdf,
    generateComputerStatusPdf,
    generateGateStatusPdf,
} from "../controllers/pdf.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = express.Router();

router.get("/transactions", authenticate, generateTransactionPdf);
router.get("/info", authenticate, generateTransactionInfoPdf);
router.get("/vehicle-info", authenticate, generateVehicleInfoPdf);
router.get(
    "/gate-wise-collection",
    authenticate,
    generateGateWiseCollectionPdf
);
router.get("/manual-opens", authenticate, generateManualOpenPdf);
router.get("/computer-user", authenticate, generateComputerUserPdf);
router.get("/computer-status", authenticate, generateComputerStatusPdf);
router.get("/gate-status", authenticate, generateGateStatusPdf);

module.exports = router;
