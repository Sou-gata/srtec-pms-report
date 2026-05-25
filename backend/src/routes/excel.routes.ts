import express from "express";
import {
    generateTransactionExcel,
    generateTransactionInfoExcel,
    generateVehicleInfoExcel,
    generateGateWiseCollectionExcel,
} from "../controllers/excel.controller";

const router = express.Router();

router.get("/transactions", generateTransactionExcel);
router.get("/info", generateTransactionInfoExcel);
router.get("/vehicle-info", generateVehicleInfoExcel);
router.get("/gate-wise-collection", generateGateWiseCollectionExcel);

module.exports = router;
