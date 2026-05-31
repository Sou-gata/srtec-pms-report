import express from "express";
import {
    generateTransactionExcel,
    generateTransactionInfoExcel,
    generateVehicleInfoExcel,
    generateGateWiseCollectionExcel,
    generateManualOpenExcel,
    generateComputerUserExcel,
    generateComputerStatusExcel,
    generateGateStatusExcel,
} from "../controllers/excel.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = express.Router();

router.get("/transactions", authenticate, generateTransactionExcel);
router.get("/info", authenticate, generateTransactionInfoExcel);
router.get("/vehicle-info", authenticate, generateVehicleInfoExcel);
router.get(
    "/gate-wise-collection",
    authenticate,
    generateGateWiseCollectionExcel
);
router.get("/manual-opens", authenticate, generateManualOpenExcel);
router.get("/computer-user", authenticate, generateComputerUserExcel);
router.get("/computer-status", authenticate, generateComputerStatusExcel);
router.get("/gate-status", authenticate, generateGateStatusExcel);

module.exports = router;
