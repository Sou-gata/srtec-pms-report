const express = require("express");
import { Request, Response } from "express";
const path = require("path");
const fs = require("fs");
import helperFunctions from "./utils/helperFunctions";

const envPath = fs.existsSync(path.resolve(__dirname, ".env"))
    ? path.resolve(__dirname, ".env")
    : fs.existsSync(path.resolve(__dirname, "../.env"))
      ? path.resolve(__dirname, "../.env")
      : path.resolve(process.cwd(), ".env");

require("dotenv").config({ path: envPath });

const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const hpp = require("hpp");
import globalErrorHandler from "./utils/globarErrorHandler";

const app = express();
const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));

app.use(
    cors({
        origin: true,
        credentials: true,
        exposedHeaders: ["Content-Disposition"],
    })
);
app.use(express.json({ limit: "500kb" }));
app.use(express.urlencoded({ extended: true, limit: "500kb" }));

app.use(hpp());

const apiLimiter = rateLimit({
    windowMs: 15 * 60, // 1 minute
    max: 100, // Limit each IP to 100 requests per 15 mins
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message:
            "Too many requests from this IP, please try again after 15 minutes",
    },
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60, // 1 minute
    max: 10, // Limit each IP to 30 login requests per 15 mins
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message:
            "Too many login attempts from this IP, please try again after 15 minutes",
    },
});

// Apply rate limiters to API routes
app.use("/api/v1/users/login", loginLimiter);
app.use("/api/v1", apiLimiter);

app.use(express.static(path.join(__dirname, "../public")));

// Routes
app.use("/api/v1/users", require("./routes/users.routes"));
app.use("/api/v1/reports", require("./routes/report.routes"));
app.use("/api/v1/pdf", require("./routes/pdf.routes"));
app.use("/api/v1/excel", require("./routes/excel.routes"));

// Asset Download Route
app.get("/api/v1/assets/download-exe", (req: Request, res: Response) => {
    const filePath = path.join(
        __dirname,
        "../public/assets/SRTECPMSAgent_Setup.exe"
    );
    res.download(filePath, "SRTECPMSAgent_Setup.exe", (err) => {
        if (err) {
            console.error("File download error:", err);
            if (!res.headersSent) {
                res.status(500).send("Error downloading file");
            }
        }
    });
});

// Fallback route for SPA client-side routing (React Router)
app.get(/^\/(?!api).*/, (req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.use(globalErrorHandler);

app.listen(PORT, () => {
    console.log(
        `Server running at http://${helperFunctions.getLocalIPv4()}:${PORT}`
    );
});
