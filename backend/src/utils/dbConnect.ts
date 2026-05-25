const sql = require("mssql");
const path = require("path");
const fs = require("fs");

const envPath = fs.existsSync(path.resolve(__dirname, ".env"))
    ? path.resolve(__dirname, ".env")
    : fs.existsSync(path.resolve(__dirname, "../.env"))
    ? path.resolve(__dirname, "../.env")
    : path.resolve(process.cwd(), ".env");

require("dotenv").config({ path: envPath });

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_HOST,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    options: {
        encrypt: false,
        trustServerCertificate: true,
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000,
    },
    requestTimeout: 30000,
};

const poolPromise = new sql.ConnectionPool(config)
    .connect()
    .then((pool: import("mssql").ConnectionPool) => {
        console.log("✅ Connected to MSSQL");
        return pool;
    })
    .catch((err: Error) => {
        console.error("❌ Database connection failed:", err);
        throw err;
    });

export { sql, poolPromise };
