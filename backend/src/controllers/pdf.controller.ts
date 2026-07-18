import { Request, Response } from "express";
import { poolPromise } from "../utils/dbConnect";
import asyncHandler from "../utils/asyncHandler";
import ejs from "ejs";
import path from "path";
import { getBrowser } from "../utils/browser";
import ApiErrorResponse from "../utils/ApiErrorResponse";
import helperFunctions from "../utils/helperFunctions";

export const generateTransactionPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            entryChecked,
            exitChecked,
            entryFromDate: rawEntryFromDate,
            entryToDate: rawEntryToDate,
            exitFromDate: rawExitFromDate,
            exitToDate: rawExitToDate,
            entryGate,
            exitGate,
            vehicleType,
            operator,
            vehicleNo,
            ticketNo,
            paymentType,
            agencyId = 1,
            sortBy = "Entry_Gate_DTM",
            sortOrder = "DESC",
            visibleColumns,
        } = req.query;

        const isEntry = entryChecked === "true";
        const isExit = exitChecked === "true";

        const entryFromDate = helperFunctions.parseToLocalSQLDate(
            rawEntryFromDate as string
        );
        const entryToDate = helperFunctions.parseToLocalSQLDate(
            rawEntryToDate as string
        );
        const exitFromDate = helperFunctions.parseToLocalSQLDate(
            rawExitFromDate as string
        );
        const exitToDate = helperFunctions.parseToLocalSQLDate(
            rawExitToDate as string
        );

        const visibleCols =
            typeof visibleColumns === "string"
                ? visibleColumns.split(",")
                : null;

        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT 
                Agency_Name, 
                Agency_Address,
                Agency_Phone_No, 
                Agency_Email, 
                Agency_Website 
            FROM Master_Agency 
            WHERE Agency_ID = @agencyId
        `);

        const agency = agencyResult.recordset[0] || {};

        // 2. Build Query for Transactions
        const request = pool.request();

        let query = `
        SELECT
            a.[Transaction_ID],
            b.[Vehicle_TYPE],
            eg.[Gate_Name] AS Entry_Gate_Name,
            xg.[Gate_Name] AS Exit_Gate_Name,
            a.[Vehicle_No],
            a.[Entry_Gate_DTM],
            a.[Exit_Gate_DTM],
            a.[Parking_Time],
            a.[Parking_Amount],
            a.[Night_Amount],
            a.[C_GST_Amount],
            a.[S_GST_Amount],
            a.[Total_Amount],
            a.[Remarks] AS [Comment],
            ${process.env.TRANSACTION_TYPE !== "false" ? "a.[Transaction_Type]" : "NULL AS [Transaction_Type]"}
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        LEFT JOIN [Master_User] u ON a.Entry_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
        LEFT JOIN [Master_User_Type] ut ON u.User_Type = ut.User_Type
        WHERE a.Agency_ID = @agencyId
    `;

        request.input("agencyId", agencyId);

        if (isEntry && isExit) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        } else if (isEntry) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
        } else if (isExit) {
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        }

        if (entryGate) {
            query += ` AND a.Entry_Gate_ID = @entryGate`;
            request.input("entryGate", entryGate);
        }
        if (exitGate) {
            query += ` AND a.Exit_Gate_ID = @exitGate`;
            request.input("exitGate", exitGate);
        }
        if (vehicleType) {
            query += ` AND a.Vehicle_ID = @vehicleType`;
            request.input("vehicleType", vehicleType);
        }
        if (operator) {
            query += ` AND a.Entry_Gate_UID = @operator`;
            request.input("operator", operator);
        }
        if (vehicleNo) {
            query += ` AND a.Vehicle_No LIKE @vehicleNo`;
            request.input("vehicleNo", `%${vehicleNo}%`);
        }
        if (ticketNo) {
            query += ` AND a.Transaction_ID LIKE @ticketNo`;
            request.input("ticketNo", `%${ticketNo}%`);
        }
        if (paymentType && process.env.TRANSACTION_TYPE !== "false") {
            query += ` AND a.Transaction_Type = @paymentType`;
            request.input("paymentType", paymentType);
        }

        const sortableColumns: { [key: string]: string } = {
            Vehicle_TYPE: "b.Vehicle_TYPE",
            Entry_Gate_DTM: "a.Entry_Gate_DTM",
            Exit_Gate_DTM: "a.Exit_Gate_DTM",
            Parking_Time: "a.Parking_Time",
            Night_Amount: "a.Night_Amount",
            Total_Amount: "a.Total_Amount",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "a.SQL_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

        const dataResult = await request.query(query);
        const transactions = dataResult.recordset;

        // Calculate Totals
        const totals = transactions.reduce(
            (acc: any, curr: any) => {
                acc.parkingAmount += Number(curr.Parking_Amount) || 0;
                acc.nightAmount += Number(curr.Night_Amount) || 0;
                acc.taxAmount +=
                    (Number(curr.C_GST_Amount) || 0) +
                    (Number(curr.S_GST_Amount) || 0);
                acc.totalAmount += Number(curr.Total_Amount) || 0;
                return acc;
            },
            {
                parkingAmount: 0,
                nightAmount: 0,
                taxAmount: 0,
                totalAmount: 0,
            }
        );

        // Determine filter names instead of IDs where possible (for a more complete implementation,
        // we would query the DB for the names of gates/operators based on their IDs)
        const filters = {
            fromDate:
                entryFromDate || exitFromDate
                    ? helperFunctions.formatDateTime(
                          (entryFromDate || exitFromDate) as any
                      )
                    : "ALL",
            toDate:
                entryToDate || exitToDate
                    ? helperFunctions.formatDateTime(
                          (entryToDate || exitToDate) as any
                      )
                    : "ALL",
            entryGate: entryGate ? `Gate ${entryGate}` : "ALL",
            exitGate: exitGate ? `Gate ${exitGate}` : "ALL",
            vehicleType: vehicleType ? `Type ${vehicleType}` : "ALL",
            operator: operator ? `Operator ${operator}` : "ALL",
            transactionType:
                isEntry && isExit
                    ? "Entry & Exit"
                    : isEntry
                      ? "Entry Only"
                      : isExit
                        ? "Exit Only"
                        : "ALL",
            paymentType: paymentType || "ALL",
        };

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 3. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/transactionReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                transactions,
                totals,
                filters,
                generatedAt,
                visibleCols,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 4. Generate PDF using Puppeteer
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });

            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                    <span>Powered By : SRTEC's CPMS v2.00</span>
                    <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                </div>
            `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Transaction_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) {
                await page.close();
            }
        }
    }
);

export const generateTransactionInfoPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            entryChecked,
            exitChecked,
            entryFromDate: rawEntryFromDate,
            entryToDate: rawEntryToDate,
            exitFromDate: rawExitFromDate,
            exitToDate: rawExitToDate,
            entryGate,
            exitGate,
            vehicleType,
            operator,
            vehicleNo,
            ticketNo,
            paymentType,
            agencyId = 1,
            sortBy = "Entry_Gate_DTM",
            sortOrder = "DESC",
            visibleColumns,
        } = req.query;

        const isEntry = entryChecked === "true";
        const isExit = exitChecked === "true";

        const entryFromDate = helperFunctions.parseToLocalSQLDate(
            rawEntryFromDate as string
        );
        const entryToDate = helperFunctions.parseToLocalSQLDate(
            rawEntryToDate as string
        );
        const exitFromDate = helperFunctions.parseToLocalSQLDate(
            rawExitFromDate as string
        );
        const exitToDate = helperFunctions.parseToLocalSQLDate(
            rawExitToDate as string
        );

        const visibleCols =
            typeof visibleColumns === "string"
                ? visibleColumns.split(",")
                : null;

        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT 
                Agency_Name, 
                Agency_Address,
                Agency_Phone_No, 
                Agency_Email, 
                Agency_Website 
            FROM Master_Agency 
            WHERE Agency_ID = @agencyId
        `);

        const agency = agencyResult.recordset[0] || {};

        // 2. Build Query for Transactions
        const request = pool.request();

        let query = `
        SELECT
            a.[Transaction_ID],
            b.[Vehicle_TYPE],
            eg.[Gate_Name] AS Entry_Gate_Name,
            xg.[Gate_Name] AS Exit_Gate_Name,
            a.[Vehicle_No],
            a.[Mobile_No],
            a.[Transporter_Name],
            a.[Remark],
            a.[Remarks] AS [Comment],
            a.[Entry_Gate_DTM],
            a.[Exit_Gate_DTM],
            a.[Total_Amount],
            ${process.env.TRANSACTION_TYPE !== "false" ? "a.[Transaction_Type]" : "NULL AS [Transaction_Type]"}
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        LEFT JOIN [Master_User] u ON a.Entry_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
        LEFT JOIN [Master_User_Type] ut ON u.User_Type = ut.User_Type
        WHERE a.Agency_ID = @agencyId
    `;

        request.input("agencyId", agencyId);

        if (isEntry && isExit) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        } else if (isEntry) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
        } else if (isExit) {
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        }

        if (entryGate) {
            query += ` AND a.Entry_Gate_ID = @entryGate`;
            request.input("entryGate", entryGate);
        }
        if (exitGate) {
            query += ` AND a.Exit_Gate_ID = @exitGate`;
            request.input("exitGate", exitGate);
        }
        if (vehicleType) {
            query += ` AND a.Vehicle_ID = @vehicleType`;
            request.input("vehicleType", vehicleType);
        }
        if (operator) {
            query += ` AND a.Entry_Gate_UID = @operator`;
            request.input("operator", operator);
        }
        if (vehicleNo) {
            query += ` AND a.Vehicle_No LIKE @vehicleNo`;
            request.input("vehicleNo", `%${vehicleNo}%`);
        }
        if (ticketNo) {
            query += ` AND a.Transaction_ID LIKE @ticketNo`;
            request.input("ticketNo", `%${ticketNo}%`);
        }
        if (paymentType && process.env.TRANSACTION_TYPE !== "false") {
            query += ` AND a.Transaction_Type = @paymentType`;
            request.input("paymentType", paymentType);
        }

        const sortableColumns: { [key: string]: string } = {
            Vehicle_TYPE: "b.Vehicle_TYPE",
            Entry_Gate_DTM: "a.Entry_Gate_DTM",
            Exit_Gate_DTM: "a.Exit_Gate_DTM",
            Total_Amount: "a.Total_Amount",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "a.SQL_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

        const dataResult = await request.query(query);
        const transactions = dataResult.recordset;

        // Calculate Totals
        const totals = transactions.reduce(
            (acc: any, curr: any) => {
                acc.totalAmount += Number(curr.Total_Amount) || 0;
                return acc;
            },
            {
                totalAmount: 0,
            }
        );

        const filters = {
            fromDate:
                entryFromDate || exitFromDate
                    ? helperFunctions.formatDateTime(
                          (entryFromDate || exitFromDate) as any
                      )
                    : "ALL",
            toDate:
                entryToDate || exitToDate
                    ? helperFunctions.formatDateTime(
                          (entryToDate || exitToDate) as any
                      )
                    : "ALL",
            entryGate: entryGate ? `Gate ${entryGate}` : "ALL",
            exitGate: exitGate ? `Gate ${exitGate}` : "ALL",
            vehicleType: vehicleType ? `Type ${vehicleType}` : "ALL",
            operator: operator ? `Operator ${operator}` : "ALL",
            transactionType:
                isEntry && isExit
                    ? "Entry & Exit"
                    : isEntry
                      ? "Entry Only"
                      : isExit
                        ? "Exit Only"
                        : "ALL",
            paymentType: paymentType || "ALL",
        };

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 3. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/transactionInfoReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                transactions,
                totals,
                filters,
                generatedAt,
                visibleCols,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 4. Generate PDF using Puppeteer
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });

            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                    <span>Powered By : SRTEC's CPMS v2.00</span>
                    <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                </div>
            `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Transaction_Info_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) {
                await page.close();
            }
        }
    }
);

export const generateVehicleInfoPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            entryChecked,
            exitChecked,
            entryFromDate: rawEntryFromDate,
            entryToDate: rawEntryToDate,
            exitFromDate: rawExitFromDate,
            exitToDate: rawExitToDate,
            entryGate,
            exitGate,
            vehicleType,
            operator,
            vehicleNo,
            ticketNo,
            paymentType,
            agencyId = 1,
            sortBy = "Entry_Gate_DTM",
            sortOrder = "DESC",
            visibleColumns,
        } = req.query;

        const isEntry = entryChecked === "true";
        const isExit = exitChecked === "true";

        const entryFromDate = helperFunctions.parseToLocalSQLDate(
            rawEntryFromDate as string
        );
        const entryToDate = helperFunctions.parseToLocalSQLDate(
            rawEntryToDate as string
        );
        const exitFromDate = helperFunctions.parseToLocalSQLDate(
            rawExitFromDate as string
        );
        const exitToDate = helperFunctions.parseToLocalSQLDate(
            rawExitToDate as string
        );

        const visibleCols =
            typeof visibleColumns === "string"
                ? visibleColumns.split(",")
                : null;

        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT 
                Agency_Name, 
                Agency_Address,
                Agency_Phone_No, 
                Agency_Email, 
                Agency_Website 
            FROM Master_Agency 
            WHERE Agency_ID = @agencyId
        `);

        const agency = agencyResult.recordset[0] || {};

        // 2. Build Query for Transactions
        const request = pool.request();

        let query = `
        SELECT
            a.[Transaction_ID],
            b.[Vehicle_TYPE],
            eg.[Gate_Name] AS Entry_Gate_Name,
            xg.[Gate_Name] AS Exit_Gate_Name,
            a.[Vehicle_No],
            a.[Mobile_No],
            a.[Transporter_Name],
            a.[Remark],
            a.[Remarks] AS [Comment],
            a.[Entry_Gate_DTM],
            a.[Exit_Gate_DTM],
            a.[Total_Amount],
            ${process.env.TRANSACTION_TYPE !== "false" ? "a.[Transaction_Type]" : "NULL AS [Transaction_Type]"}
        FROM [Data_Transaction] a
        INNER JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        LEFT JOIN [Master_User] u ON a.Entry_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
        LEFT JOIN [Master_User_Type] ut ON u.User_Type = ut.User_Type
        WHERE a.Agency_ID = @agencyId
            AND a.Direction = 0
            AND a.Vehicle_No != '--'
            AND b.IsActive = 1
    `;

        request.input("agencyId", agencyId);

        if (isEntry && isExit) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        } else if (isEntry) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
        } else if (isExit) {
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        }

        if (entryGate) {
            query += ` AND a.Entry_Gate_ID = @entryGate`;
            request.input("entryGate", entryGate);
        }
        if (exitGate) {
            query += ` AND a.Exit_Gate_ID = @exitGate`;
            request.input("exitGate", exitGate);
        }
        if (vehicleType) {
            query += ` AND a.Vehicle_ID = @vehicleType`;
            request.input("vehicleType", vehicleType);
        }
        if (operator) {
            query += ` AND a.Entry_Gate_UID = @operator`;
            request.input("operator", operator);
        }
        if (vehicleNo) {
            query += ` AND a.Vehicle_No LIKE @vehicleNo`;
            request.input("vehicleNo", `%${vehicleNo}%`);
        }
        if (ticketNo) {
            query += ` AND a.Transaction_ID LIKE @ticketNo`;
            request.input("ticketNo", `%${ticketNo}%`);
        }
        if (paymentType && process.env.TRANSACTION_TYPE !== "false") {
            query += ` AND a.Transaction_Type = @paymentType`;
            request.input("paymentType", paymentType);
        }

        const sortableColumns: { [key: string]: string } = {
            Vehicle_TYPE: "b.Vehicle_TYPE",
            Entry_Gate_DTM: "a.Entry_Gate_DTM",
            Exit_Gate_DTM: "a.Exit_Gate_DTM",
            Total_Amount: "a.Total_Amount",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "a.SQL_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

        const dataResult = await request.query(query);
        const transactions = dataResult.recordset;

        // Calculate Totals
        const totals = transactions.reduce(
            (acc: any, curr: any) => {
                acc.totalAmount += Number(curr.Total_Amount) || 0;
                return acc;
            },
            {
                totalAmount: 0,
            }
        );

        const filters = {
            fromDate:
                entryFromDate || exitFromDate
                    ? helperFunctions.formatDateTime(
                          (entryFromDate || exitFromDate) as any
                      )
                    : "ALL",
            toDate:
                entryToDate || exitToDate
                    ? helperFunctions.formatDateTime(
                          (entryToDate || exitToDate) as any
                      )
                    : "ALL",
            entryGate: entryGate ? `Gate ${entryGate}` : "ALL",
            exitGate: exitGate ? `Gate ${exitGate}` : "ALL",
            vehicleType: vehicleType ? `Type ${vehicleType}` : "ALL",
            operator: operator ? `Operator ${operator}` : "ALL",
            transactionType:
                isEntry && isExit
                    ? "Entry & Exit"
                    : isEntry
                      ? "Entry Only"
                      : isExit
                        ? "Exit Only"
                        : "ALL",
            paymentType: paymentType || "ALL",
        };

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 3. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/vehicleInfoReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                transactions,
                totals,
                filters,
                generatedAt,
                visibleCols,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 4. Generate PDF using Puppeteer
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });

            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                    <span>Powered By : SRTEC's CPMS v2.00</span>
                    <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                </div>
            `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Vehicle_Info_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) {
                await page.close();
            }
        }
    }
);

export const generateGateWiseCollectionPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            entryChecked,
            exitChecked,
            entryFromDate: rawEntryFromDate,
            entryToDate: rawEntryToDate,
            exitFromDate: rawExitFromDate,
            exitToDate: rawExitToDate,
            entryGate,
            exitGate,
            vehicleType,
            operator,
            vehicleNo,
            ticketNo,
            paymentType,
            agencyId = 1,
        } = req.query;

        const isEntry = entryChecked === "true";
        const isExit = exitChecked === "true";

        const entryFromDate = helperFunctions.parseToLocalSQLDate(
            rawEntryFromDate as string
        );
        const entryToDate = helperFunctions.parseToLocalSQLDate(
            rawEntryToDate as string
        );
        const exitFromDate = helperFunctions.parseToLocalSQLDate(
            rawExitFromDate as string
        );
        const exitToDate = helperFunctions.parseToLocalSQLDate(
            rawExitToDate as string
        );

        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT 
                Agency_Name, 
                Agency_Address,
                Agency_Phone_No, 
                Agency_Email, 
                Agency_Website 
            FROM Master_Agency 
            WHERE Agency_ID = @agencyId
        `);

        const agency = agencyResult.recordset[0] || {};

        // 2. Build Query for Transactions
        const request = pool.request();
        let filterClause = `
        WHERE a.Agency_ID = @agencyId
        AND a.Exit_Gate_DTM IS NOT NULL
    `;

        request.input("agencyId", agencyId);

        if (isEntry && isExit) {
            if (entryFromDate) {
                filterClause += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                filterClause += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
            if (exitFromDate) {
                filterClause += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                filterClause += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        } else if (isEntry) {
            if (entryFromDate) {
                filterClause += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                filterClause += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
        } else if (isExit) {
            if (exitFromDate) {
                filterClause += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                filterClause += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        }

        if (entryGate) {
            filterClause += ` AND a.Entry_Gate_ID = @entryGate`;
            request.input("entryGate", entryGate);
        }
        if (exitGate) {
            filterClause += ` AND a.Exit_Gate_ID = @exitGate`;
            request.input("exitGate", exitGate);
        }
        if (vehicleType) {
            filterClause += ` AND a.Vehicle_ID = @vehicleType`;
            request.input("vehicleType", vehicleType);
        }
        if (operator) {
            filterClause += ` AND a.Exit_Gate_UID = @operator`;
            request.input("operator", operator);
        }
        if (vehicleNo) {
            filterClause += ` AND a.Vehicle_No LIKE @vehicleNo`;
            request.input("vehicleNo", `%${vehicleNo}%`);
        }
        if (ticketNo) {
            filterClause += ` AND a.Transaction_ID LIKE @ticketNo`;
            request.input("ticketNo", `%${ticketNo}%`);
        }
        if (paymentType && process.env.TRANSACTION_TYPE !== "false") {
            filterClause += ` AND a.Transaction_Type = @paymentType`;
            request.input("paymentType", paymentType);
        }

        let mainQuery = `
        SELECT 
            a.[Transaction_ID],
            a.[Vehicle_No],
            b.[Vehicle_TYPE],
            eg.[Gate_Name] AS Entry_Gate_Name,
            a.[Entry_Gate_DTM],
            xg.[Gate_Name] AS Exit_Gate_Name,
            a.[Exit_Gate_DTM],
            a.[Parking_Time],
            a.[Parking_Amount],
            a.[Night_Amount],
            (ISNULL(a.[C_GST_Amount], 0) + ISNULL(a.[S_GST_Amount], 0)) AS Tax_Amount,
            a.[Total_Amount],
            ${process.env.TRANSACTION_TYPE !== "false" ? "a.[Transaction_Type]" : "NULL AS [Transaction_Type]"},
            u.[User_Name] AS Operator_Name
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        LEFT JOIN [Master_User] u ON a.Exit_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
        ${filterClause}
        ORDER BY CAST(a.Exit_Gate_DTM AS DATE) ASC, xg.Gate_Name, u.User_Name, a.Exit_Gate_DTM ASC
    `;

        const dataResult = await request.query(mainQuery);
        const rawData = dataResult.recordset;

        // 3. Process Data for Grouping and Subtotals
        const processedData: any[] = [];
        let currentDate: string | null = null;
        let currentGate: string | null = null;
        let currentOperator: string | null = null;

        let dateTotal = 0;
        let gateTotal = 0;
        let operatorTotal = 0;
        let operatorCount = 0;
        let allTotal = 0;

        rawData.forEach((item: any, index: number) => {
            const itemDate = new Date(item.Exit_Gate_DTM).toLocaleDateString(
                "en-GB",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                }
            );
            const itemGate = item.Exit_Gate_Name || "--";
            const itemOperator = item.Operator_Name || "--";

            if (currentDate !== null && currentDate !== itemDate) {
                processedData.push({
                    type: "total-count-op",
                    count: operatorCount,
                    date: currentDate,
                    gate: currentGate,
                    opName: currentOperator,
                });
                processedData.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });
                processedData.push({
                    type: "total-gate",
                    gateName: currentGate,
                    total: gateTotal,
                    date: currentDate,
                });
                processedData.push({
                    type: "total-date",
                    dateStr: currentDate,
                    total: dateTotal,
                });
                operatorTotal = 0;
                gateTotal = 0;
                dateTotal = 0;
                operatorCount = 0;
            } else if (currentGate !== null && currentGate !== itemGate) {
                processedData.push({
                    type: "total-count-op",
                    count: operatorCount,
                    date: currentDate,
                    gate: currentGate,
                    opName: currentOperator,
                });
                processedData.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });
                processedData.push({
                    type: "total-gate",
                    gateName: currentGate,
                    total: gateTotal,
                    date: currentDate,
                });
                operatorTotal = 0;
                gateTotal = 0;
                operatorCount = 0;
            } else if (
                currentOperator !== null &&
                currentOperator !== itemOperator
            ) {
                processedData.push({
                    type: "total-count-op",
                    count: operatorCount,
                    date: currentDate,
                    gate: currentGate,
                    opName: currentOperator,
                });
                processedData.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });
                operatorTotal = 0;
                operatorCount = 0;
            }

            currentDate = itemDate;
            currentGate = itemGate;
            currentOperator = itemOperator;

            dateTotal += item.Total_Amount;
            gateTotal += item.Total_Amount;
            operatorTotal += item.Total_Amount;
            operatorCount++;
            allTotal += item.Total_Amount;

            processedData.push({
                type: "data",
                ...item,
                itemDate,
                itemGate,
                itemOperator,
            });

            if (index === rawData.length - 1) {
                processedData.push({
                    type: "total-count-op",
                    count: operatorCount,
                    date: currentDate,
                    gate: currentGate,
                    opName: currentOperator,
                });
                processedData.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });
                processedData.push({
                    type: "total-gate",
                    gateName: currentGate,
                    total: gateTotal,
                    date: currentDate,
                });
                processedData.push({
                    type: "total-date",
                    dateStr: currentDate,
                    total: dateTotal,
                });
            }
        });

        // Calculate spans
        for (let i = 0; i < processedData.length; i++) {
            const row = processedData[i];

            // Date Span
            if (
                i === 0 ||
                (processedData[i - 1].itemDate || processedData[i - 1].date) !==
                    (row.itemDate || row.date) ||
                processedData[i - 1].type === "total-date"
            ) {
                let span = 0;
                for (let j = i; j < processedData.length; j++) {
                    if (
                        (processedData[j].itemDate || processedData[j].date) ===
                        (row.itemDate || row.date)
                    ) {
                        if (processedData[j].type !== "total-date") span++;
                        else break;
                    } else break;
                }
                row.dateSpan = span;
            }

            // Gate Span
            if (
                i === 0 ||
                (processedData[i - 1].itemGate || processedData[i - 1].gate) !==
                    (row.itemGate || row.gate) ||
                (processedData[i - 1].itemDate || processedData[i - 1].date) !==
                    (row.itemDate || row.date) ||
                processedData[i - 1].type === "total-gate"
            ) {
                let span = 0;
                for (let j = i; j < processedData.length; j++) {
                    if (
                        (processedData[j].itemGate || processedData[j].gate) ===
                            (row.itemGate || row.gate) &&
                        (processedData[j].itemDate || processedData[j].date) ===
                            (row.itemDate || row.date)
                    ) {
                        if (
                            processedData[j].type !== "total-gate" &&
                            processedData[j].type !== "total-date"
                        )
                            span++;
                        else break;
                    } else break;
                }
                row.gateSpan = span;
            }

            // Operator Span
            if (
                i === 0 ||
                (processedData[i - 1].itemOperator ||
                    processedData[i - 1].opName) !==
                    (row.itemOperator || row.opName) ||
                (processedData[i - 1].itemGate || processedData[i - 1].gate) !==
                    (row.itemGate || row.gate) ||
                (processedData[i - 1].itemDate || processedData[i - 1].date) !==
                    (row.itemDate || row.date) ||
                processedData[i - 1].type === "total-op" ||
                processedData[i - 1].type === "total-count-op"
            ) {
                let span = 0;
                for (let j = i; j < processedData.length; j++) {
                    if (
                        (processedData[j].itemOperator ||
                            processedData[j].opName) ===
                            (row.itemOperator || row.opName) &&
                        (processedData[j].itemGate || processedData[j].gate) ===
                            (row.itemGate || row.gate) &&
                        (processedData[j].itemDate || processedData[j].date) ===
                            (row.itemDate || row.date)
                    ) {
                        if (processedData[j].type === "data") span++;
                        else break;
                    } else break;
                }
                row.opSpan = span;
            }
        }

        const filters = {
            fromDate:
                entryFromDate || exitFromDate
                    ? new Date(
                          (entryFromDate || exitFromDate) as any
                      ).toLocaleString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                      })
                    : "ALL",
            toDate:
                entryToDate || exitToDate
                    ? new Date(
                          (entryToDate || exitToDate) as any
                      ).toLocaleString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                      })
                    : "ALL",
            operator: operator ? `Operator ${operator}` : "ALL",
            transactionType:
                isEntry && isExit
                    ? "Entry & Exit"
                    : isEntry
                      ? "Entry Only"
                      : isExit
                        ? "Exit Only"
                        : "ALL",
            paymentType: paymentType || "ALL",
        };

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 4. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/gateWiseCollectionReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                data: processedData,
                allTotal,
                filters,
                generatedAt,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 5. Generate PDF
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });
            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                    <span>Powered By : SRTEC's CPMS v2.00</span>
                    <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                </div>
            `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Gate_Wise_Collection_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) await page.close();
        }
    }
);

export const generateManualOpenPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            entryChecked,
            exitChecked,
            entryFromDate: rawEntryFromDate,
            entryToDate: rawEntryToDate,
            exitFromDate: rawExitFromDate,
            exitToDate: rawExitToDate,
            entryGate,
            exitGate,
            agencyId = 1,
            sortBy = "Entry_Gate_DTM",
            sortOrder = "DESC",
            visibleColumns,
        } = req.query;

        const isEntry = entryChecked === "true";
        const isExit = exitChecked === "true";

        const entryFromDate = helperFunctions.parseToLocalSQLDate(
            rawEntryFromDate as string
        );
        const entryToDate = helperFunctions.parseToLocalSQLDate(
            rawEntryToDate as string
        );
        const exitFromDate = helperFunctions.parseToLocalSQLDate(
            rawExitFromDate as string
        );
        const exitToDate = helperFunctions.parseToLocalSQLDate(
            rawExitToDate as string
        );

        const visibleCols =
            typeof visibleColumns === "string"
                ? visibleColumns.split(",")
                : null;

        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT 
                Agency_Name, 
                Agency_Address,
                Agency_Phone_No, 
                Agency_Email, 
                Agency_Website 
            FROM Master_Agency 
            WHERE Agency_ID = @agencyId
        `);

        const agency = agencyResult.recordset[0] || {};

        // 2. Fetch Transactions Data
        const request = pool.request();

        let filterClause = `
            WHERE a.Agency_ID = @agencyId
              AND a.Vehicle_No = '--'
              AND a.Transaction_Type = 'manual open'
        `;

        request.input("agencyId", agencyId);

        if (isEntry) {
            filterClause += ` AND a.Direction = 0 AND a.Exit_Gate_DTM IS NULL`;
            if (entryFromDate) {
                filterClause += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                filterClause += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
        } else if (isExit) {
            filterClause += ` AND a.Direction = 1`;
            if (exitFromDate) {
                filterClause += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                filterClause += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        }

        if (entryGate) {
            filterClause += ` AND a.Entry_Gate_ID = @entryGate`;
            request.input("entryGate", entryGate);
        }

        if (exitGate) {
            filterClause += ` AND a.Exit_Gate_ID = @exitGate`;
            request.input("exitGate", exitGate);
        }

        let query = `
        SELECT 
            a.[SrNo],
            a.[SQL_DTM],
            a.[Agency_ID],
            a.[Transaction_ID],
            a.[Direction],
            a.[Vehicle_ID],
            a.[Vehicle_No],
            a.[Mobile_No],
            a.[Card_SN],
            a.[Entry_Gate_ID],
            a.[Entry_Gate_UID],
            a.[Entry_Gate_DTM],
            a.[Exit_Gate_ID],
            a.[Exit_Gate_UID],
            a.[Exit_Gate_DTM],
            a.[Parking_Time],
            a.[Parking_Amount],
            a.[Total_Amount],
            a.[Transaction_Type],
            a.[Remark],
            eu.[User_Name] AS Entry_User,
            xu.[User_Name] AS Exit_User,
            eg.[Gate_Name] AS Entry_Gate_Name,
            xg.[Gate_Name] AS Exit_Gate_Name
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        LEFT JOIN [Master_User] eu ON a.Entry_Gate_UID = eu.User_ID AND a.Agency_ID = eu.Agency_ID
        LEFT JOIN [Master_User] xu ON a.Exit_Gate_UID = xu.User_ID AND a.Agency_ID = xu.Agency_ID
        ${filterClause}
        `;

        const sortableColumns: { [key: string]: string } = {
            Transaction_ID: "a.Transaction_ID",
            Entry_Gate_DTM: "a.Entry_Gate_DTM",
            Exit_Gate_DTM: "a.Exit_Gate_DTM",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "a.SQL_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

        const dataResult = await request.query(query);
        const transactions = dataResult.recordset;

        let fromDateStr = "ALL";
        let toDateStr = "ALL";
        if (isEntry) {
            fromDateStr = entryFromDate
                ? helperFunctions.formatDateTime(entryFromDate)
                : "ALL";
            toDateStr = entryToDate
                ? helperFunctions.formatDateTime(entryToDate)
                : "ALL";
        } else if (isExit) {
            fromDateStr = exitFromDate
                ? helperFunctions.formatDateTime(exitFromDate)
                : "ALL";
            toDateStr = exitToDate
                ? helperFunctions.formatDateTime(exitToDate)
                : "ALL";
        }

        const filters = {
            fromDate: fromDateStr,
            toDate: toDateStr,
            entryGate: entryGate ? `Gate ${entryGate}` : "ALL",
            exitGate: exitGate ? `Gate ${exitGate}` : "ALL",
            transactionType: isEntry
                ? "Entry Only"
                : isExit
                  ? "Exit Only"
                  : "ALL",
        };

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 3. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/manualOpenReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                transactions,
                filters,
                generatedAt,
                visibleCols,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 4. Generate PDF using Puppeteer
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });

            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                    <span>Powered By : SRTEC's CPMS v2.00</span>
                    <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                </div>
            `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Manual_Open_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) {
                await page.close();
            }
        }
    }
);

export const generateComputerUserPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            fromDate: rawFromDate,
            toDate: rawToDate,
            computer,
            operator,
            transactionType,
            agencyId = 1,
            sortBy = "LogIn_DTM",
            sortOrder = "DESC",
            visibleColumns,
        } = req.query;

        const fromDate = helperFunctions.parseToLocalSQLDate(
            rawFromDate as string
        );
        const toDate = helperFunctions.parseToLocalSQLDate(rawToDate as string);

        const visibleCols =
            typeof visibleColumns === "string"
                ? visibleColumns.split(",")
                : null;
        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT Agency_Name, Agency_Address, Agency_Phone_No, Agency_Email, Agency_Website 
            FROM Master_Agency WHERE Agency_ID = @agencyId
        `);
        const agency = agencyResult.recordset[0] || {};

        // 2. Fetch Transactions Data
        const request = pool.request();
        request.input("agencyId", agencyId);

        let query = `
        SELECT 
            lg.[SrNo],
            lg.[Session_ID],
            lg.[LogIn_DTM],
            lg.[LogOut_DTM],
            lg.[Agency_ID],
            lg.[User_ID],
            u.[User_Name],
            u.[User_LoginID],
            u.[User_Type],
            lg.[Computer_ID],
            mc.[Computer_Code],
            mc.[Computer_SN],
            lg.[Computer_App_Version],
            mc.[IsActive],
            CONVERT(VARCHAR(8), DATEADD(SECOND, DATEDIFF(SECOND, lg.[LogIn_DTM], ISNULL(lg.[LogOut_DTM], GETDATE())), 0), 108) AS Session_Duration
        FROM [Data_Login_Computer] lg
        INNER JOIN [Master_Computer] mc ON lg.Computer_ID = mc.Computer_ID AND lg.Agency_ID = mc.Agency_ID
        LEFT JOIN [Master_User] u ON lg.User_ID = u.User_ID AND lg.Agency_ID = u.Agency_ID
        WHERE lg.Agency_ID = @agencyId
        `;

        if (transactionType === "entry-only") {
            if (fromDate) {
                query += ` AND lg.LogIn_DTM >= @fromDate`;
                request.input("fromDate", fromDate);
            }
            if (toDate) {
                query += ` AND lg.LogIn_DTM <= @toDate`;
                request.input("toDate", toDate);
            }
        } else if (transactionType === "exit-only") {
            if (fromDate) {
                query += ` AND lg.LogOut_DTM >= @fromDate`;
                request.input("fromDate", fromDate);
            }
            if (toDate) {
                query += ` AND lg.LogOut_DTM <= @toDate`;
                request.input("toDate", toDate);
            }
        } else if (transactionType === "entry-exit") {
            if (fromDate && toDate) {
                query += ` AND ((lg.LogIn_DTM >= @fromDate AND lg.LogIn_DTM <= @toDate) OR (lg.LogOut_DTM >= @fromDate AND lg.LogOut_DTM <= @toDate))`;
                request.input("fromDate", fromDate);
                request.input("toDate", toDate);
            } else if (fromDate) {
                query += ` AND (lg.LogIn_DTM >= @fromDate OR lg.LogOut_DTM >= @fromDate)`;
                request.input("fromDate", fromDate);
            } else if (toDate) {
                query += ` AND (lg.LogIn_DTM <= @toDate OR lg.LogOut_DTM <= @toDate)`;
                request.input("toDate", toDate);
            }
        } else {
            if (fromDate) {
                query += ` AND lg.LogIn_DTM >= @fromDate`;
                request.input("fromDate", fromDate);
            }
            if (toDate) {
                query += ` AND lg.LogIn_DTM <= @toDate`;
                request.input("toDate", toDate);
            }
        }

        if (computer) {
            query += ` AND lg.Computer_ID = @computer`;
            request.input("computer", computer);
        }
        if (operator) {
            query += ` AND lg.User_ID = @operator`;
            request.input("operator", operator);
        }

        const sortableColumns: { [key: string]: string } = {
            LogIn_DTM: "lg.LogIn_DTM",
            LogOut_DTM: "lg.LogOut_DTM",
            User_Name: "u.User_Name",
            Computer_Code: "mc.Computer_Code",
            Computer_SN: "mc.Computer_SN",
            Computer_App_Version: "lg.Computer_App_Version",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "lg.LogIn_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";
        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

        const dataResult = await request.query(query);
        const data = dataResult.recordset;

        const filters = {
            fromDate: fromDate
                ? helperFunctions.formatDateTime(fromDate)
                : "ALL",
            toDate: toDate ? helperFunctions.formatDateTime(toDate) : "ALL",
            computer: computer ? `Computer ${computer}` : "ALL",
            operator: operator ? `Operator ${operator}` : "ALL",
        };

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 3. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/computerUserReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                data,
                filters,
                generatedAt,
                visibleCols,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 4. Generate PDF
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });

            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                    <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                        <span>Powered By : SRTEC's CPMS v2.00</span>
                        <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                    </div>
                `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Computer_User_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) await page.close();
        }
    }
);

export const generateComputerStatusPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            agencyId = 1,
            sortBy = "Status_DTM",
            sortOrder = "DESC",
            visibleColumns,
        } = req.query;

        const visibleCols =
            typeof visibleColumns === "string"
                ? visibleColumns.split(",")
                : null;
        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT Agency_Name, Agency_Address, Agency_Phone_No, Agency_Email, Agency_Website 
            FROM Master_Agency WHERE Agency_ID = @agencyId
        `);
        const agency = agencyResult.recordset[0] || {};

        // 2. Fetch Data
        const request = pool.request();
        request.input("agencyId", agencyId);

        let query = `
        SELECT 
            ds.[SrNo],
            ds.[Status_DTM],
            ds.[Agency_ID],
            ds.[User_ID],
            ds.[Computer_SN],
            ds.[Computer_App_Version],
            mc.[Computer_ID],
            mc.[Computer_Code],
            mc.[IsActive] AS Computer_IsActive,
            mu.[User_Name],
            mu.[User_LoginID],
            mut.[User_Rights]
        FROM [Data_Status_Computer] ds
        INNER JOIN [Master_Computer] mc ON ds.[Computer_SN] = mc.[Computer_SN]
        INNER JOIN [Master_User] mu ON ds.[User_ID] = mu.[User_ID]
        INNER JOIN [Master_User_Type] mut ON mu.[User_Type] = mut.[User_Type]
        WHERE ds.[Agency_ID] = @agencyId
        AND mu.[Agency_ID] = @agencyId
        `;

        const sortableColumns: { [key: string]: string } = {
            Status_DTM: "ds.Status_DTM",
            User_Name: "mu.User_Name",
            Computer_Code: "mc.Computer_Code",
            Computer_SN: "ds.Computer_SN",
            Computer_App_Version: "ds.Computer_App_Version",
            Computer_IsActive: "mc.IsActive",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "ds.Status_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";
        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

        const dataResult = await request.query(query);
        const data = dataResult.recordset;

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 3. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/computerStatusReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                data,
                generatedAt,
                visibleCols,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 4. Generate PDF
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });

            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                    <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                        <span>Powered By : SRTEC's CPMS v2.00</span>
                        <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                    </div>
                `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Computer_Status_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) await page.close();
        }
    }
);

export const generateGateStatusPdf = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            agencyId = 1,
            sortBy = "Status_DTM",
            sortOrder = "DESC",
            visibleColumns,
        } = req.query;

        const visibleCols =
            typeof visibleColumns === "string"
                ? visibleColumns.split(",")
                : null;
        const pool = await poolPromise;

        // 1. Fetch Agency Details
        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
            SELECT Agency_Name, Agency_Address, Agency_Phone_No, Agency_Email, Agency_Website 
            FROM Master_Agency WHERE Agency_ID = @agencyId
        `);
        const agency = agencyResult.recordset[0] || {};

        // 2. Fetch Data
        const request = pool.request();
        request.input("agencyId", agencyId);

        let query = `
        SELECT 
            dsg.[SrNo],
            dsg.[Status_DTM],
            dsg.[Agency_ID],
            dsg.[User_ID],
            dsg.[Gate_ID],
            dsg.[Gate_App_Version],
            dsg.[Gate_Direction],
            dsg.[Pending_Count],
            dsg.[Battery],
            dsg.[Network],
            mg.[Gate_Code],
            mg.[Gate_Name],
            mg.[Gate_SN],
            mg.[Gate_Direction] AS MasterGate_Direction,
            mg.[IsActive] AS Gate_IsActive,
            mu.[User_Name],
            mu.[User_LoginID],
            mut.[User_Rights]
        FROM [Master_Gate] mg
        LEFT JOIN [Data_Status_Gate] dsg ON dsg.[Gate_ID] = mg.[Gate_ID]
        LEFT JOIN [Master_User] mu ON dsg.[User_ID] = mu.[User_ID] AND mu.[Agency_ID] = mg.[Agency_ID]
        LEFT JOIN [Master_User_Type] mut ON mu.[User_Type] = mut.[User_Type]
        WHERE mg.[Agency_ID] = @agencyId
        `;

        const sortableColumns: { [key: string]: string } = {
            Status_DTM: "dsg.Status_DTM",
            User_Name: "mu.User_Name",
            Gate_Code: "mg.Gate_Code",
            Gate_Name: "mg.Gate_Name",
            Gate_SN: "mg.Gate_SN",
            Gate_App_Version: "dsg.Gate_App_Version",
            Gate_Direction: "dsg.Gate_Direction",
            Gate_IsActive: "mg.IsActive",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "dsg.Status_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";
        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

        const dataResult = await request.query(query);
        const data = dataResult.recordset;

        const now = new Date();
        const generatedAt = now
            .toLocaleString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            })
            .replace(",", " -");

        // 3. Render EJS Template
        const templatePath = path.join(
            __dirname,
            "../templates/gateStatusReport.ejs"
        );
        let html: string;
        try {
            html = await ejs.renderFile(templatePath, {
                agency,
                data,
                generatedAt,
                visibleCols,
            });
        } catch (err) {
            console.error("Template Render Error:", err);
            throw new ApiErrorResponse(500, "Failed to render PDF template");
        }

        // 4. Generate PDF
        let page;
        try {
            const browser = await getBrowser();
            page = await browser.newPage();
            await page.setContent(html, { waitUntil: "load" });

            const pdfBuffer = await page.pdf({
                format: "A4",
                landscape: true,
                printBackground: true,
                displayHeaderFooter: true,
                headerTemplate: "<span></span>",
                footerTemplate: `
                    <div style="font-size: 8px; width: 100%; text-align: center; display: flex; justify-content: space-between; padding: 0 10mm; font-family: 'Times New Roman', Times, serif;">
                        <span>Powered By : SRTEC's CPMS v2.00</span>
                        <span>Page : <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                    </div>
                `,
                margin: {
                    top: "10mm",
                    bottom: "15mm",
                    left: "10mm",
                    right: "10mm",
                },
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=Gate_Status_Report_${helperFunctions.getcurrentTimeStamp()}.pdf`
            );
            res.send(Buffer.from(pdfBuffer));
        } catch (error) {
            console.error("PDF Generation Error:", error);
            throw new ApiErrorResponse(500, "Failed to generate PDF");
        } finally {
            if (page) await page.close();
        }
    }
);
