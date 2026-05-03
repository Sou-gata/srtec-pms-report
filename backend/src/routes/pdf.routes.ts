import express from "express";
import {
    generateTransactionPdf,
    generateTransactionInfoPdf,
    generateVehicleInfoPdf,
    generateGateWiseCollectionPdf,
} from "../controllers/pdf.controller";

const router = express.Router();

router.get("/transactions", generateTransactionPdf);
router.get("/info", generateTransactionInfoPdf);
router.get("/vehicle-info", generateVehicleInfoPdf);
router.get("/gate-wise-collection", generateGateWiseCollectionPdf);

module.exports = router;
