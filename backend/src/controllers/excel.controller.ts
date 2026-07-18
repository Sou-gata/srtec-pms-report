import { Request, Response } from "express";
import { poolPromise } from "../utils/dbConnect";
import asyncHandler from "../utils/asyncHandler";
import ApiErrorResponse from "../utils/ApiErrorResponse";
import helperFunctions from "../utils/helperFunctions";
import ExcelJS from "exceljs";

// Helper to style a single cell
const styleCell = (
    cell: ExcelJS.Cell,
    fontName = "Times New Roman",
    fontSize = 9,
    bold = false,
    alignment: Partial<ExcelJS.Alignment> = {
        horizontal: "center",
        vertical: "middle",
    },
    fillBg?: string
) => {
    cell.font = { name: fontName, size: fontSize, bold: bold };
    cell.alignment = alignment;
    cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
    };
    if (fillBg) {
        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: fillBg },
        };
    }
};

const centerAlign: Partial<ExcelJS.Alignment> = {
    horizontal: "center",
    vertical: "middle",
};
const rightAlign: Partial<ExcelJS.Alignment> = {
    horizontal: "right",
    vertical: "middle",
};

// Helper for standard agency headers
const applyBrandingHeader = (
    ws: ExcelJS.Worksheet,
    agency: any,
    totalCols: number
) => {
    // Row 1: Agency Name
    ws.mergeCells(1, 1, 1, totalCols);
    const nameCell = ws.getCell(1, 1);
    nameCell.value = agency.Agency_Name || "SAI SULPHONET PVT LTD";
    styleCell(nameCell, "Times New Roman", 16, true, {
        horizontal: "center",
        vertical: "middle",
    });
    nameCell.font.color = { argb: "008000" };
    nameCell.font.underline = true;
    nameCell.border = {};
    ws.getRow(1).height = 25;

    // Row 2: Address
    ws.mergeCells(2, 1, 2, totalCols);
    const addrCell = ws.getCell(2, 1);
    addrCell.value = agency.Agency_Address || "Kolkata";
    styleCell(addrCell, "Times New Roman", 10, false, {
        horizontal: "center",
        vertical: "middle",
    });
    addrCell.border = {};
    ws.getRow(2).height = 15;

    // Row 3: Phone / Fax
    ws.mergeCells(3, 1, 3, totalCols);
    const phoneCell = ws.getCell(3, 1);
    phoneCell.value = `Phone : ${agency.Agency_Phone_No || ""}, Fax : ${agency.Agency_Fax || ""}`;
    styleCell(phoneCell, "Times New Roman", 10, false, {
        horizontal: "center",
        vertical: "middle",
    });
    phoneCell.border = {};
    ws.getRow(3).height = 15;

    // Row 4: Email / Website
    ws.mergeCells(4, 1, 4, totalCols);
    const contactCell = ws.getCell(4, 1);
    contactCell.value = `Email : ${agency.Agency_Email || ""}, Web: ${agency.Agency_Website || ""}`;
    styleCell(contactCell, "Times New Roman", 10, false, {
        horizontal: "center",
        vertical: "middle",
    });
    contactCell.border = {};
    ws.getRow(4).height = 15;
};

// Helper for standard report title
const applyReportTitle = (
    ws: ExcelJS.Worksheet,
    title: string,
    generatedAt: string,
    totalCols: number
) => {
    ws.mergeCells(6, 1, 6, totalCols);
    const titleCell = ws.getCell(6, 1);
    titleCell.value = `REPORT - ${title} @ ${generatedAt}`;
    styleCell(
        titleCell,
        "Times New Roman",
        11,
        true,
        { horizontal: "center", vertical: "middle" },
        "E0E0E0"
    );
    ws.getRow(6).height = 22;
};

// Helper for standard filters
const applyFilters = (ws: ExcelJS.Worksheet, filters: any) => {
    const labelStyle = { name: "Times New Roman", size: 9, bold: true };
    const valueStyle = { name: "Times New Roman", size: 9 };

    // Row 8
    const label1 = ws.getCell("A8");
    label1.value =
        filters.exitGate !== undefined && filters.exitGate !== "ALL"
            ? "Exit Gate:"
            : "Entry Gate:";
    label1.font = labelStyle;
    const val1 = ws.getCell("B8");
    val1.value =
        filters.exitGate !== undefined && filters.exitGate !== "ALL"
            ? filters.exitGate
            : filters.entryGate || "ALL";
    val1.font = valueStyle;

    const label2 = ws.getCell("D8");
    label2.value = "Vehicle Type:";
    label2.font = labelStyle;
    label2.alignment = centerAlign;
    const val2 = ws.getCell("E8");
    val2.value = filters.vehicleType || "ALL";
    val2.font = valueStyle;
    val2.alignment = centerAlign;

    const label3 = ws.getCell("G8");
    label3.value = "From Date/Time:";
    label3.font = labelStyle;
    label3.alignment = rightAlign;
    const val3 = ws.getCell("H8");
    val3.value = filters.fromDate || "ALL";
    val3.font = valueStyle;
    val3.alignment = rightAlign;

    // Row 9
    const label4 = ws.getCell("A9");
    label4.value = "Operator:";
    label4.font = labelStyle;
    const val4 = ws.getCell("B9");
    val4.value = filters.operator || "ALL";
    val4.font = valueStyle;

    const label5 = ws.getCell("D9");
    label5.value = "Trans. Type:";
    label5.font = labelStyle;
    label5.alignment = centerAlign;
    const val5 = ws.getCell("E9");
    val5.value = filters.transactionType || "ALL";
    val5.font = valueStyle;
    val5.alignment = centerAlign;

    const label6 = ws.getCell("G9");
    label6.value = "To Date/Time:";
    label6.font = labelStyle;
    label6.alignment = rightAlign;
    const val6 = ws.getCell("H9");
    val6.value = filters.toDate || "ALL";
    val6.font = valueStyle;
    val6.alignment = rightAlign;

    // Row 10
    const label7 = ws.getCell("D10");
    label7.value = "Payment Type:";
    label7.font = labelStyle;
    label7.alignment = centerAlign;
    const val7 = ws.getCell("E10");
    val7.value = filters.paymentType || "ALL";
    val7.font = valueStyle;
    val7.alignment = centerAlign;

    ws.getRow(8).height = 15;
    ws.getRow(9).height = 15;
    ws.getRow(10).height = 15;
};

// Helper to write Excel workbook to response stream
const sendWorkbook = async (
    res: Response,
    workbook: ExcelJS.Workbook,
    filename: string
) => {
    res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
    await workbook.xlsx.write(res);
    res.end();
};

export const generateTransactionExcel = asyncHandler(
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
            SELECT Agency_Name, Agency_Address, Agency_Phone_No, Agency_Email, Agency_Website
            FROM Master_Agency 
            WHERE SrNo = @agencyId OR Agency_ID = @agencyId
        `);
        const agency = agencyResult.recordset[0] || {};

        // 2. Fetch Transactions Data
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

        // 3. Setup Workbook & Styles
        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet("Transaction Details");

        const allColumns = [
            { key: "SrNo", header: "SR.", width: 5 },
            { key: "Transaction_ID", header: "TICKET NO.", width: 15 },
            { key: "Transaction_Type", header: "TRANS. TYPE", width: 12 },
            { key: "Vehicle_TYPE", header: "VEHICLE TYPE", width: 15 },
            { key: "Vehicle_No", header: "VEHICLE NO.", width: 12 },
            { key: "Comment", header: "COMMENT", width: 20 },
            { key: "Entry_Gate_DTM", header: "ENTRY DATE / TIME", width: 20 },
            { key: "Entry_Gate_Name", header: "ENTRY GATE", width: 15 },
            { key: "Exit_Gate_DTM", header: "EXIT DATE / TIME", width: 20 },
            { key: "Exit_Gate_Name", header: "EXIT GATE", width: 15 },
            { key: "Parking_Time", header: "PARKING TIME", width: 12 },
            { key: "Parking_Amount", header: "PARKING AMOUNT", width: 15 },
            { key: "Night_Amount", header: "NIGHT AMOUNT", width: 15 },
            { key: "C_GST_Amount", header: "TAX AMOUNT", width: 15 },
            { key: "Total_Amount", header: "TOTAL AMOUNT", width: 15 },
        ];

        const showCol = (key: string) =>
            !visibleCols || visibleCols.includes(key);
        const activeCols = allColumns.filter((c) => showCol(c.key));

        applyBrandingHeader(ws, agency, activeCols.length);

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

        applyReportTitle(
            ws,
            "TRANSACTION DETAIL",
            generatedAt,
            activeCols.length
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
        applyFilters(ws, filters);

        // 4. Write Data Table Headers
        const headerRowIdx = 12;
        ws.getRow(headerRowIdx).height = 25;
        activeCols.forEach((col, cIdx) => {
            const cell = ws.getCell(headerRowIdx, cIdx + 1);
            cell.value = col.header;
            styleCell(
                cell,
                "Times New Roman",
                9,
                true,
                { horizontal: "center", vertical: "middle" },
                "E0E0E0"
            );
            ws.getColumn(cIdx + 1).width = col.width;
        });

        // 5. Write Data Rows & Calculate Totals
        let dataRowIdx = 13;
        let totalParking = 0,
            totalNight = 0,
            totalTax = 0,
            totalAmount = 0;

        transactions.forEach((tx: any, index: number) => {
            ws.getRow(dataRowIdx).height = 18;
            let activeColIdx = 1;

            const taxVal =
                (Number(tx.C_GST_Amount) || 0) + (Number(tx.S_GST_Amount) || 0);
            totalParking += Number(tx.Parking_Amount) || 0;
            totalNight += Number(tx.Night_Amount) || 0;
            totalTax += taxVal;
            totalAmount += Number(tx.Total_Amount) || 0;

            activeCols.forEach((col) => {
                const cell = ws.getCell(dataRowIdx, activeColIdx);
                let val: any = "";
                let alignment: Partial<ExcelJS.Alignment> = {
                    horizontal: "center",
                    vertical: "middle",
                };

                if (col.key === "SrNo") {
                    val = index + 1;
                } else if (col.key === "Transaction_ID") {
                    val = tx.Transaction_ID;
                } else if (col.key === "Transaction_Type") {
                    val = tx.Transaction_Type
                        ? tx.Transaction_Type.toUpperCase()
                        : "--";
                } else if (col.key === "Vehicle_TYPE") {
                    val = tx.Vehicle_TYPE || "";
                } else if (col.key === "Vehicle_No") {
                    val = tx.Vehicle_No || "";
                } else if (col.key === "Comment") {
                    val = tx.Comment || "";
                } else if (col.key === "Entry_Gate_DTM") {
                    val = tx.Entry_Gate_DTM
                        ? helperFunctions.formatDateTime(tx.Entry_Gate_DTM)
                        : "";
                } else if (col.key === "Entry_Gate_Name") {
                    val = tx.Entry_Gate_Name || "";
                } else if (col.key === "Exit_Gate_DTM") {
                    val = tx.Exit_Gate_DTM
                        ? helperFunctions.formatDateTime(tx.Exit_Gate_DTM)
                        : "";
                } else if (col.key === "Exit_Gate_Name") {
                    val = tx.Exit_Gate_Name || "";
                } else if (col.key === "Parking_Time") {
                    val = tx.Parking_Time || 0;
                } else if (col.key === "Parking_Amount") {
                    val = Number(tx.Parking_Amount || 0);
                    cell.numFmt = "0.00";
                    alignment = { horizontal: "right" };
                } else if (col.key === "Night_Amount") {
                    val = Number(tx.Night_Amount || 0);
                    cell.numFmt = "0.00";
                    alignment = { horizontal: "right" };
                } else if (col.key === "C_GST_Amount") {
                    val = taxVal;
                    cell.numFmt = "0.00";
                    alignment = { horizontal: "right" };
                } else if (col.key === "Total_Amount") {
                    val = Number(tx.Total_Amount || 0);
                    cell.numFmt = "0.00";
                    alignment = { horizontal: "right" };
                }

                cell.value = val;
                styleCell(cell, "Times New Roman", 9, false, alignment);
                activeColIdx++;
            });
            dataRowIdx++;
        });

        if (transactions.length === 0) {
            ws.mergeCells(dataRowIdx, 1, dataRowIdx, activeCols.length);
            const emptyCell = ws.getCell(dataRowIdx, 1);
            emptyCell.value = "No data available";
            styleCell(emptyCell, "Times New Roman", 9, false, {
                horizontal: "center",
            });
            dataRowIdx++;
        }

        // 6. Write Footer / Totals Row
        ws.getRow(dataRowIdx).height = 20;
        const labelCols = [
            "SrNo",
            "Transaction_ID",
            "Transaction_Type",
            "Vehicle_TYPE",
            "Vehicle_No",
            "Comment",
            "Entry_Gate_DTM",
            "Entry_Gate_Name",
            "Exit_Gate_DTM",
            "Exit_Gate_Name",
            "Parking_Time",
        ];
        const labelColsCount = labelCols.filter((k) => showCol(k)).length;

        ws.mergeCells(dataRowIdx, 1, dataRowIdx, labelColsCount);
        const footerLabelCell = ws.getCell(dataRowIdx, 1);
        footerLabelCell.value = "ALL TOTAL :";
        styleCell(
            footerLabelCell,
            "Times New Roman",
            9,
            true,
            { horizontal: "right", vertical: "middle" },
            "E0E0E0"
        );

        // Initialize all footer cells with background styling
        for (let c = 1; c <= activeCols.length; c++) {
            const cell = ws.getCell(dataRowIdx, c);
            styleCell(
                cell,
                "Times New Roman",
                9,
                true,
                cell.alignment || { horizontal: "center" },
                "E0E0E0"
            );
        }

        let activeColIdx = labelColsCount + 1;
        activeCols.slice(labelColsCount).forEach((col) => {
            const cell = ws.getCell(dataRowIdx, activeColIdx);
            cell.alignment = { horizontal: "right" };
            cell.numFmt = "0.00";
            if (col.key === "Parking_Amount") cell.value = totalParking;
            if (col.key === "Night_Amount") cell.value = totalNight;
            if (col.key === "C_GST_Amount") cell.value = totalTax;
            if (col.key === "Total_Amount") cell.value = totalAmount;
            activeColIdx++;
        });

        await sendWorkbook(
            res,
            workbook,
            `Transaction_Report_${helperFunctions.getcurrentTimeStamp()}.xlsx`
        );
    }
);

const generateInfoExcelGeneric = async (
    req: Request,
    res: Response,
    title: string,
    filenamePrefix: string,
    isPending = false
) => {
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
        typeof visibleColumns === "string" ? visibleColumns.split(",") : null;
    const pool = await poolPromise;

    const agencyResult = await pool.request().input("agencyId", agencyId)
        .query(`
            SELECT Agency_Name, Agency_Address, Agency_Phone_No, Agency_Email, Agency_Website
            FROM Master_Agency 
            WHERE SrNo = @agencyId OR Agency_ID = @agencyId
        `);
    const agency = agencyResult.recordset[0] || {};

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
        ${isPending ? "INNER" : "LEFT"} JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        LEFT JOIN [Master_User] u ON a.Entry_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
        LEFT JOIN [Master_User_Type] ut ON u.User_Type = ut.User_Type
        WHERE a.Agency_ID = @agencyId
        ${isPending ? "AND a.Direction = 0 AND a.Vehicle_No != '--' AND b.IsActive = 1" : ""}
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

    const validatedSortBy = sortableColumns[sortBy as string] || "a.SQL_DTM";
    const validatedSortOrder =
        (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";
    query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder};`;

    const dataResult = await request.query(query);
    const transactions = dataResult.recordset;

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet(title);

    const allColumns = [
        { key: "SrNo", header: "SR.", width: 5 },
        { key: "Transaction_ID", header: "TICKET NO.", width: 15 },
        { key: "Transaction_Type", header: "TRANS. TYPE", width: 12 },
        { key: "Vehicle_TYPE", header: "VEHICLE TYPE", width: 15 },
        { key: "Vehicle_No", header: "VEHICLE NO.", width: 12 },
        { key: "Mobile_No", header: "MOBILE NO.", width: 15 },
        { key: "Transporter_Name", header: "TRANSPORTER NAME", width: 20 },
        { key: "Remarks", header: "REMARKS", width: 20 },
        { key: "Comment", header: "COMMENT", width: 20 },
        { key: "Entry_Gate_DTM", header: "ENTRY DATE / TIME", width: 20 },
        { key: "Entry_Gate_Name", header: "ENTRY GATE", width: 15 },
        { key: "Exit_Gate_DTM", header: "EXIT DATE / TIME", width: 20 },
        { key: "Exit_Gate_Name", header: "EXIT GATE", width: 15 },
        { key: "Total_Amount", header: "TOTAL AMOUNT", width: 15 },
    ];

    const showCol = (key: string) => !visibleCols || visibleCols.includes(key);
    const activeCols = allColumns.filter((c) => showCol(c.key));

    applyBrandingHeader(ws, agency, activeCols.length);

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

    applyReportTitle(ws, title.toUpperCase(), generatedAt, activeCols.length);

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
    applyFilters(ws, filters);

    // Headers
    const headerRowIdx = 12;
    ws.getRow(headerRowIdx).height = 25;
    activeCols.forEach((col, cIdx) => {
        const cell = ws.getCell(headerRowIdx, cIdx + 1);
        cell.value = col.header;
        styleCell(
            cell,
            "Times New Roman",
            9,
            true,
            { horizontal: "center", vertical: "middle" },
            "E0E0E0"
        );
        ws.getColumn(cIdx + 1).width = col.width;
    });

    // Data rows
    let dataRowIdx = 13;
    let totalAmount = 0;

    transactions.forEach((tx: any, index: number) => {
        ws.getRow(dataRowIdx).height = 18;
        let activeColIdx = 1;
        totalAmount += Number(tx.Total_Amount) || 0;

        activeCols.forEach((col) => {
            const cell = ws.getCell(dataRowIdx, activeColIdx);
            let val: any = "";
            let alignment: Partial<ExcelJS.Alignment> = {
                horizontal: "center",
                vertical: "middle",
            };

            if (col.key === "SrNo") {
                val = index + 1;
            } else if (col.key === "Transaction_ID") {
                val = tx.Transaction_ID;
            } else if (col.key === "Transaction_Type") {
                val = tx.Transaction_Type
                    ? tx.Transaction_Type.toUpperCase()
                    : "--";
            } else if (col.key === "Vehicle_TYPE") {
                val = tx.Vehicle_TYPE || "";
            } else if (col.key === "Vehicle_No") {
                val = tx.Vehicle_No || "";
            } else if (col.key === "Mobile_No") {
                val = tx.Mobile_No || "";
            } else if (col.key === "Transporter_Name") {
                val = tx.Transporter_Name || "";
            } else if (col.key === "Remarks") {
                val = tx.Remark || "";
            } else if (col.key === "Comment") {
                val = tx.Comment || "";
            } else if (col.key === "Entry_Gate_DTM") {
                val = tx.Entry_Gate_DTM
                    ? helperFunctions.formatDateTime(tx.Entry_Gate_DTM)
                    : "";
            } else if (col.key === "Entry_Gate_Name") {
                val = tx.Entry_Gate_Name || "";
            } else if (col.key === "Exit_Gate_DTM") {
                val = tx.Exit_Gate_DTM
                    ? helperFunctions.formatDateTime(tx.Exit_Gate_DTM)
                    : "";
            } else if (col.key === "Exit_Gate_Name") {
                val = tx.Exit_Gate_Name || "";
            } else if (col.key === "Total_Amount") {
                val = Number(tx.Total_Amount || 0);
                cell.numFmt = "0.00";
                alignment = { horizontal: "right" };
            }

            cell.value = val;
            styleCell(cell, "Times New Roman", 9, false, alignment);
            activeColIdx++;
        });
        dataRowIdx++;
    });

    if (transactions.length === 0) {
        ws.mergeCells(dataRowIdx, 1, dataRowIdx, activeCols.length);
        const emptyCell = ws.getCell(dataRowIdx, 1);
        emptyCell.value = "No data available";
        styleCell(emptyCell, "Times New Roman", 9, false, {
            horizontal: "center",
        });
        dataRowIdx++;
    }

    // Totals row
    ws.getRow(dataRowIdx).height = 20;
    const labelCols = [
        "SrNo",
        "Transaction_ID",
        "Transaction_Type",
        "Vehicle_TYPE",
        "Vehicle_No",
        "Mobile_No",
        "Transporter_Name",
        "Remarks",
        "Comment",
        "Entry_Gate_DTM",
        "Entry_Gate_Name",
        "Exit_Gate_DTM",
        "Exit_Gate_Name",
    ];
    const labelColsCount = labelCols.filter((k) => showCol(k)).length;

    ws.mergeCells(dataRowIdx, 1, dataRowIdx, labelColsCount);
    const footerLabelCell = ws.getCell(dataRowIdx, 1);
    footerLabelCell.value = "ALL TOTAL :";
    styleCell(
        footerLabelCell,
        "Times New Roman",
        9,
        true,
        { horizontal: "right", vertical: "middle" },
        "E0E0E0"
    );

    for (let c = 1; c <= activeCols.length; c++) {
        const cell = ws.getCell(dataRowIdx, c);
        styleCell(
            cell,
            "Times New Roman",
            9,
            true,
            cell.alignment || { horizontal: "center" },
            "E0E0E0"
        );
    }

    if (showCol("Total_Amount")) {
        const cell = ws.getCell(dataRowIdx, labelColsCount + 1);
        cell.value = totalAmount;
        cell.numFmt = "0.00";
        cell.alignment = { horizontal: "right" };
    }

    await sendWorkbook(
        res,
        workbook,
        `${filenamePrefix}_${helperFunctions.getcurrentTimeStamp()}.xlsx`
    );
};

export const generateTransactionInfoExcel = asyncHandler(
    async (req: Request, res: Response) => {
        await generateInfoExcelGeneric(
            req,
            res,
            "Transaction Info",
            "Transaction_Info_Report"
        );
    }
);

export const generateVehicleInfoExcel = asyncHandler(
    async (req: Request, res: Response) => {
        await generateInfoExcelGeneric(
            req,
            res,
            "Vehicle Info",
            "Vehicle_Info_Report",
            true
        );
    }
);

export const generateGateWiseCollectionExcel = asyncHandler(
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

        const agencyResult = await pool.request().input("agencyId", agencyId)
            .query(`
                SELECT Agency_Name, Agency_Address, Agency_Phone_No, Agency_Email, Agency_Website
                FROM Master_Agency 
                WHERE SrNo = @agencyId OR Agency_ID = @agencyId
            `);
        const agency = agencyResult.recordset[0] || {};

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

        // Process Groupings (identical logic to pdf.controller)
        const processedData: any[] = [];
        let currentDate: string | null = null;
        let currentGate: string | null = null;
        let currentOperator: string | null = null;

        let dateTotal = 0,
            gateTotal = 0,
            operatorTotal = 0,
            operatorCount = 0,
            allTotal = 0;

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

        // Calculate spans for cell merging (same logic)
        for (let i = 0; i < processedData.length; i++) {
            const row = processedData[i];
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

        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet("Gate Wise Collection");

        const totalCols = 15;
        applyBrandingHeader(ws, agency, totalCols);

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

        applyReportTitle(
            ws,
            "GATE WISE COLLECTION DETAIL",
            generatedAt,
            totalCols
        );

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
            exitGate: exitGate ? `Gate ${exitGate}` : "ALL",
            vehicleType: vehicleType ? `Type ${vehicleType}` : "ALL",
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
        applyFilters(ws, filters);

        // Headers
        const headers = [
            { header: "DATE", width: 15 },
            { header: "EXIT GATE", width: 15 },
            { header: "OPERATOR", width: 15 },
            { header: "TICKET NO.", width: 15 },
            { header: "TRANS. TYPE", width: 12 },
            { header: "TIME", width: 12 },
            { header: "VEHICLE TYPE", width: 15 },
            { header: "VEHICLE NO.", width: 12 },
            { header: "ENTRY DATE / TIME", width: 20 },
            { header: "ENTRY GATE", width: 15 },
            { header: "PARKING TIME (Min.)", width: 12 },
            { header: "PARKING AMOUNT", width: 15 },
            { header: "NIGHT AMOUNT", width: 15 },
            { header: "TAX AMOUNT", width: 15 },
            { header: "TOTAL AMOUNT", width: 15 },
        ];

        const headerRowIdx = 12;
        ws.getRow(headerRowIdx).height = 25;
        headers.forEach((h, cIdx) => {
            const cell = ws.getCell(headerRowIdx, cIdx + 1);
            cell.value = h.header;
            styleCell(
                cell,
                "Times New Roman",
                8,
                true,
                { horizontal: "center", vertical: "middle" },
                "F0F0F0"
            );
            ws.getColumn(cIdx + 1).width = h.width;
        });

        let rIndex = 13;
        let dateSpanLeft = 0;
        let gateSpanLeft = 0;
        let opSpanLeft = 0;

        processedData.forEach((row: any) => {
            ws.getRow(rIndex).height = 18;
            let colsSkipped = 0;

            // 1. Date Span
            if (dateSpanLeft > 0) {
                dateSpanLeft--;
                colsSkipped++;
            } else if (row.dateSpan) {
                const cell = ws.getCell(rIndex, 1);
                cell.value = row.itemDate || row.date;
                styleCell(cell, "Times New Roman", 8, false, {
                    horizontal: "center",
                    vertical: "middle",
                });
                if (row.dateSpan > 1) {
                    ws.mergeCells(rIndex, 1, rIndex + row.dateSpan - 1, 1);
                }
                dateSpanLeft = row.dateSpan - 1;
            }

            // 2. Gate Span
            if (gateSpanLeft > 0) {
                gateSpanLeft--;
                colsSkipped++;
            } else if (row.gateSpan) {
                const cell = ws.getCell(rIndex, 2);
                cell.value = row.itemGate || row.gate;
                styleCell(cell, "Times New Roman", 8, false, {
                    horizontal: "center",
                    vertical: "middle",
                });
                if (row.gateSpan > 1) {
                    ws.mergeCells(rIndex, 2, rIndex + row.gateSpan - 1, 2);
                }
                gateSpanLeft = row.gateSpan - 1;
            }

            // 3. Write Row Contents based on type
            if (row.type === "data") {
                // Operator Span
                if (opSpanLeft > 0) {
                    opSpanLeft--;
                } else if (row.opSpan) {
                    const cell = ws.getCell(rIndex, 3);
                    cell.value = row.itemOperator;
                    styleCell(cell, "Times New Roman", 8, false, {
                        horizontal: "center",
                        vertical: "middle",
                    });
                    if (row.opSpan > 1) {
                        ws.mergeCells(rIndex, 3, rIndex + row.opSpan - 1, 3);
                    }
                    opSpanLeft = row.opSpan - 1;
                }

                // Other columns
                ws.getCell(rIndex, 4).value = row.Transaction_ID;
                ws.getCell(rIndex, 5).value = row.Transaction_Type
                    ? row.Transaction_Type.toUpperCase()
                    : "--";
                ws.getCell(rIndex, 6).value = new Date(
                    row.Exit_Gate_DTM
                ).toLocaleTimeString("en-GB", {
                    timeZone: "UTC",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: false,
                });
                ws.getCell(rIndex, 7).value = row.Vehicle_TYPE;
                ws.getCell(rIndex, 8).value = row.Vehicle_No;
                ws.getCell(rIndex, 9).value = row.Entry_Gate_DTM
                    ? helperFunctions.formatDateTime(row.Entry_Gate_DTM)
                    : "";
                ws.getCell(rIndex, 10).value = row.Entry_Gate_Name;
                ws.getCell(rIndex, 11).value = Number(row.Parking_Time || 0);

                const pAmt = ws.getCell(rIndex, 12);
                pAmt.value = Number(row.Parking_Amount);
                pAmt.numFmt = "0.00";
                pAmt.alignment = { horizontal: "right" };
                const nAmt = ws.getCell(rIndex, 13);
                nAmt.value = Number(row.Night_Amount);
                nAmt.numFmt = "0.00";
                nAmt.alignment = { horizontal: "right" };
                const tAmt = ws.getCell(rIndex, 14);
                tAmt.value = Number(row.Tax_Amount);
                tAmt.numFmt = "0.00";
                tAmt.alignment = { horizontal: "right" };
                const totAmt = ws.getCell(rIndex, 15);
                totAmt.value = Number(row.Total_Amount);
                totAmt.numFmt = "0.00";
                totAmt.alignment = { horizontal: "right" };

                // Apply regular styles to cells 3-15
                for (let c = 3; c <= 15; c++) {
                    // Skip cell 3 if it was merged and we are not on the start of the merge
                    if (c === 3 && ws.getCell(rIndex, 3).value === undefined)
                        continue;
                    const cell = ws.getCell(rIndex, c);
                    styleCell(
                        cell,
                        "Times New Roman",
                        8,
                        false,
                        cell.alignment || {
                            horizontal: "center",
                            vertical: "middle",
                        }
                    );
                }
            } else if (row.type === "total-count-op") {
                const startCol = 3;
                const lblCell = ws.getCell(rIndex, startCol);
                lblCell.value = "TOTAL";
                styleCell(lblCell, "Times New Roman", 8, true, centerAlign);

                const countCell = ws.getCell(rIndex, startCol + 1);
                countCell.value = row.count;
                styleCell(countCell, "Times New Roman", 8, true, centerAlign);

                ws.mergeCells(rIndex, startCol + 2, rIndex, 14);
                for (let c = startCol + 2; c <= 14; c++) {
                    const cell = ws.getCell(rIndex, c);
                    styleCell(cell, "Times New Roman", 8, true, centerAlign);
                }

                const valCell = ws.getCell(rIndex, 15);
                valCell.value = 0.0;
                valCell.numFmt = "0.00";
                styleCell(valCell, "Times New Roman", 8, true, {
                    horizontal: "right",
                });
            } else if (
                row.type === "total-op" ||
                row.type === "total-gate" ||
                row.type === "total-date"
            ) {
                const startCol = 1 + colsSkipped;
                let bgColor = "E8E8E8";
                let label = "";

                if (row.type === "total-op") {
                    bgColor = "E8E8E8";
                    label = `[ ${row.opName} ] :`;
                } else if (row.type === "total-gate") {
                    bgColor = "D8D8D8";
                    label = `[ ${row.gateName} ] :`;
                } else if (row.type === "total-date") {
                    bgColor = "C8C8C8";
                    // In total-date, first cell is "TOTAL" (centered), then next merged block is "[ Date ] :"
                    const totCell = ws.getCell(rIndex, startCol);
                    totCell.value = "TOTAL";
                    styleCell(
                        totCell,
                        "Times New Roman",
                        8,
                        true,
                        centerAlign,
                        bgColor
                    );

                    ws.mergeCells(rIndex, startCol + 1, rIndex, 14);
                    for (let c = startCol + 1; c <= 14; c++) {
                        const cell = ws.getCell(rIndex, c);
                        styleCell(
                            cell,
                            "Times New Roman",
                            8,
                            true,
                            rightAlign,
                            bgColor
                        );
                    }
                    const lblCell = ws.getCell(rIndex, startCol + 1);
                    lblCell.value = `[ ${row.dateStr} ] :`;

                    const valCell = ws.getCell(rIndex, 15);
                    valCell.value = Number(row.total);
                    valCell.numFmt = "0.00";
                    styleCell(
                        valCell,
                        "Times New Roman",
                        8,
                        true,
                        rightAlign,
                        bgColor
                    );

                    rIndex++;
                    return; // already handled
                }

                ws.mergeCells(rIndex, startCol, rIndex, 14);
                for (let c = startCol; c <= 15; c++) {
                    const cell = ws.getCell(rIndex, c);
                    styleCell(
                        cell,
                        "Times New Roman",
                        8,
                        true,
                        rightAlign,
                        bgColor
                    );
                }
                const lblCell = ws.getCell(rIndex, startCol);
                lblCell.value = label;

                const valCell = ws.getCell(rIndex, 15);
                valCell.value = Number(row.total);
                valCell.numFmt = "0.00";
                valCell.alignment = rightAlign;
            }

            rIndex++;
        });

        // Grand total row
        ws.getRow(rIndex).height = 20;
        ws.mergeCells(rIndex, 1, rIndex, 3);
        const totLabel1 = ws.getCell(rIndex, 1);
        totLabel1.value = "TOTAL";
        styleCell(totLabel1, "Times New Roman", 9, true, centerAlign, "B8B8B8");

        ws.mergeCells(rIndex, 4, rIndex, 14);
        for (let c = 4; c <= 14; c++) {
            const cell = ws.getCell(rIndex, c);
            styleCell(cell, "Times New Roman", 9, true, rightAlign, "B8B8B8");
        }
        const totLabel2 = ws.getCell(rIndex, 4);
        totLabel2.value = "ALL TOTAL :";

        const allTotCell = ws.getCell(rIndex, 15);
        allTotCell.value = allTotal;
        allTotCell.numFmt = "0.00";
        styleCell(allTotCell, "Times New Roman", 9, true, rightAlign, "B8B8B8");

        await sendWorkbook(
            res,
            workbook,
            `Gate_Wise_Collection_Report_${helperFunctions.getcurrentTimeStamp()}.xlsx`
        );
    }
);

export const generateManualOpenExcel = asyncHandler(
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
                SELECT Agency_Name, Agency_Address, Agency_Phone_No, Agency_Email, Agency_Website
                FROM Master_Agency 
                WHERE SrNo = @agencyId OR Agency_ID = @agencyId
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

        // 3. Setup Workbook & Styles
        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet("Manual Opens");

        const allColumns = [
            { key: "SrNo", header: "SR.", width: 5 },
            { key: "Transaction_ID", header: "TICKET NO.", width: 15 },
            { key: "Entry_Gate_DTM", header: "ENTRY DATE / TIME", width: 20 },
            { key: "Entry_Gate_Name", header: "ENTRY GATE", width: 15 },
            { key: "Entry_User", header: "ENTRY USER", width: 15 },
            { key: "Exit_Gate_DTM", header: "EXIT DATE / TIME", width: 20 },
            { key: "Exit_Gate_Name", header: "EXIT GATE", width: 15 },
            { key: "Exit_User", header: "EXIT USER", width: 15 },
        ];

        const showCol = (key: string) =>
            !visibleCols || visibleCols.includes(key);
        const activeCols = allColumns.filter((c) => showCol(c.key));

        applyBrandingHeader(ws, agency, activeCols.length);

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

        applyReportTitle(ws, "MANUAL OPENS", generatedAt, activeCols.length);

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
        applyFilters(ws, filters);

        // 4. Write Data Table Headers
        const headerRowIdx = 12;
        ws.getRow(headerRowIdx).height = 25;
        activeCols.forEach((col, cIdx) => {
            const cell = ws.getCell(headerRowIdx, cIdx + 1);
            cell.value = col.header;
            styleCell(
                cell,
                "Times New Roman",
                9,
                true,
                { horizontal: "center", vertical: "middle" },
                "E0E0E0"
            );
            ws.getColumn(cIdx + 1).width = col.width;
        });

        // 5. Write Data Rows
        let dataRowIdx = 13;

        transactions.forEach((tx: any, index: number) => {
            ws.getRow(dataRowIdx).height = 18;
            let activeColIdx = 1;

            const hasEntry = !!tx.Entry_Gate_DTM;
            const hasExit = !!tx.Exit_Gate_DTM;
            const showEntry = !(hasEntry && hasExit);

            activeCols.forEach((col) => {
                const cell = ws.getCell(dataRowIdx, activeColIdx);
                let val: any = "";
                let alignment: Partial<ExcelJS.Alignment> = {
                    horizontal: "center",
                    vertical: "middle",
                };

                if (col.key === "SrNo") {
                    val = index + 1;
                } else if (col.key === "Transaction_ID") {
                    val = tx.Transaction_ID;
                } else if (col.key === "Entry_Gate_DTM") {
                    val =
                        showEntry && tx.Entry_Gate_DTM
                            ? helperFunctions.formatDateTime(tx.Entry_Gate_DTM)
                            : "--";
                } else if (col.key === "Entry_Gate_Name") {
                    val =
                        showEntry && tx.Entry_Gate_Name
                            ? tx.Entry_Gate_Name
                            : "--";
                } else if (col.key === "Entry_User") {
                    val = showEntry && tx.Entry_User ? tx.Entry_User : "--";
                } else if (col.key === "Exit_Gate_DTM") {
                    val = tx.Exit_Gate_DTM
                        ? helperFunctions.formatDateTime(tx.Exit_Gate_DTM)
                        : "--";
                } else if (col.key === "Exit_Gate_Name") {
                    val = tx.Exit_Gate_Name || "--";
                } else if (col.key === "Exit_User") {
                    val = tx.Exit_User || "--";
                }

                cell.value = val;
                styleCell(cell, "Times New Roman", 9, false, alignment);
                activeColIdx++;
            });
            dataRowIdx++;
        });

        if (transactions.length === 0) {
            ws.mergeCells(dataRowIdx, 1, dataRowIdx, activeCols.length);
            const emptyCell = ws.getCell(dataRowIdx, 1);
            emptyCell.value = "No data available";
            styleCell(emptyCell, "Times New Roman", 9, false, {
                horizontal: "center",
            });
            dataRowIdx++;
        }

        await sendWorkbook(
            res,
            workbook,
            `Manual_Open_Report_${helperFunctions.getcurrentTimeStamp()}.xlsx`
        );
    }
);

export const generateComputerUserExcel = asyncHandler(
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
            FROM Master_Agency 
            WHERE SrNo = @agencyId OR Agency_ID = @agencyId
        `);
        const agency = agencyResult.recordset[0] || {};

        // 2. Fetch Data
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
        const transactions = dataResult.recordset;

        // 3. Setup Workbook
        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet("Computer User Details");

        const allColumns = [
            { key: "SrNo", header: "SR.", width: 5 },
            { key: "LogIn_DTM", header: "LOGIN DATE / TIME", width: 20 },
            { key: "LogOut_DTM", header: "LOGOUT DATE / TIME", width: 20 },
            { key: "Session_Duration", header: "SESSION DURATION", width: 15 },
            { key: "User_Name", header: "USER / OPERATOR", width: 20 },
            { key: "Computer_Code", header: "CODE", width: 12 },
            { key: "Computer_SN", header: "COMPUTER S/N", width: 20 },
            { key: "Computer_App_Version", header: "APP. VERSION", width: 15 },
        ];

        const showCol = (key: string) =>
            !visibleCols || visibleCols.includes(key);
        const activeCols = allColumns.filter((c) => showCol(c.key));

        applyBrandingHeader(ws, agency, activeCols.length);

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

        applyReportTitle(
            ws,
            "COMPUTER USER DETAIL",
            generatedAt,
            activeCols.length
        );

        // Apply custom filters representation to excel filters table
        const filters = {
            fromDate: fromDate
                ? helperFunctions.formatDateTime(fromDate)
                : "ALL",
            toDate: toDate ? helperFunctions.formatDateTime(toDate) : "ALL",
            computer: computer ? `Computer ${computer}` : "ALL",
            operator: operator ? `Operator ${operator}` : "ALL",
        };
        const mappedFilters = {
            entryGate: computer ? `Computer ${computer}` : "ALL",
            operator: operator || "ALL",
            fromDate: filters.fromDate,
            toDate: filters.toDate,
        };
        applyFilters(ws, mappedFilters);

        // 4. Write Data Table Headers
        const headerRowIdx = 12;
        ws.getRow(headerRowIdx).height = 25;
        activeCols.forEach((col, cIdx) => {
            const cell = ws.getCell(headerRowIdx, cIdx + 1);
            cell.value = col.header;
            styleCell(
                cell,
                "Times New Roman",
                9,
                true,
                { horizontal: "center", vertical: "middle" },
                "E0E0E0"
            );
            ws.getColumn(cIdx + 1).width = col.width;
        });

        // 5. Write Data Rows
        let dataRowIdx = 13;
        transactions.forEach((tx: any, index: number) => {
            ws.getRow(dataRowIdx).height = 18;
            let activeColIdx = 1;

            activeCols.forEach((col) => {
                const cell = ws.getCell(dataRowIdx, activeColIdx);
                let val: any = "";

                if (col.key === "SrNo") {
                    val = index + 1;
                } else if (col.key === "LogIn_DTM") {
                    val = tx.LogIn_DTM
                        ? helperFunctions.formatDateTime(tx.LogIn_DTM)
                        : "--";
                } else if (col.key === "LogOut_DTM") {
                    val = tx.LogOut_DTM
                        ? helperFunctions.formatDateTime(tx.LogOut_DTM)
                        : "--";
                } else if (col.key === "Session_Duration") {
                    val = tx.Session_Duration || "00:00:00";
                } else if (col.key === "User_Name") {
                    val = tx.User_Name || "--";
                } else if (col.key === "Computer_Code") {
                    val = tx.Computer_Code || "--";
                } else if (col.key === "Computer_SN") {
                    val = tx.Computer_SN || "--";
                } else if (col.key === "Computer_App_Version") {
                    val = tx.Computer_App_Version || "--";
                }

                cell.value = val;
                styleCell(cell, "Times New Roman", 9, false, centerAlign);
                activeColIdx++;
            });
            dataRowIdx++;
        });

        if (transactions.length === 0) {
            ws.mergeCells(dataRowIdx, 1, dataRowIdx, activeCols.length);
            const emptyCell = ws.getCell(dataRowIdx, 1);
            emptyCell.value = "No data available";
            styleCell(emptyCell, "Times New Roman", 9, false, {
                horizontal: "center",
            });
        }

        await sendWorkbook(
            res,
            workbook,
            `Computer_User_Report_${helperFunctions.getcurrentTimeStamp()}.xlsx`
        );
    }
);

export const generateComputerStatusExcel = asyncHandler(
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
            FROM Master_Agency 
            WHERE SrNo = @agencyId OR Agency_ID = @agencyId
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
        const transactions = dataResult.recordset;

        // 3. Setup Workbook
        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet("Computer Status");

        const allColumns = [
            { key: "SrNo", header: "SR.", width: 5 },
            { key: "Status_DTM", header: "STATUS DATE / TIME", width: 20 },
            { key: "User_Name", header: "USER", width: 20 },
            { key: "Computer_Code", header: "CODE", width: 12 },
            { key: "Computer_SN", header: "COMPUTER S/N", width: 20 },
            { key: "Computer_App_Version", header: "APP. VERSION", width: 15 },
            { key: "Status", header: "STATUS", width: 12 },
        ];

        const showCol = (key: string) =>
            !visibleCols || visibleCols.includes(key);
        const activeCols = allColumns.filter((c) => showCol(c.key));

        applyBrandingHeader(ws, agency, activeCols.length);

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

        applyReportTitle(
            ws,
            "COMPUTER STATUS REPORT",
            generatedAt,
            activeCols.length
        );

        // Write empty / simple filters row
        applyFilters(ws, { fromDate: "ALL", toDate: "ALL" });

        // 4. Write Data Table Headers
        const headerRowIdx = 12;
        ws.getRow(headerRowIdx).height = 25;
        activeCols.forEach((col, cIdx) => {
            const cell = ws.getCell(headerRowIdx, cIdx + 1);
            cell.value = col.header;
            styleCell(
                cell,
                "Times New Roman",
                9,
                true,
                { horizontal: "center", vertical: "middle" },
                "E0E0E0"
            );
            ws.getColumn(cIdx + 1).width = col.width;
        });

        // 5. Write Data Rows
        let dataRowIdx = 13;
        transactions.forEach((tx: any, index: number) => {
            ws.getRow(dataRowIdx).height = 18;
            let activeColIdx = 1;

            activeCols.forEach((col) => {
                const cell = ws.getCell(dataRowIdx, activeColIdx);
                let val: any = "";

                if (col.key === "SrNo") {
                    val = index + 1;
                } else if (col.key === "Status_DTM") {
                    val = tx.Status_DTM
                        ? helperFunctions.formatDateTime(tx.Status_DTM)
                        : "--";
                } else if (col.key === "User_Name") {
                    val = tx.User_Name || "--";
                } else if (col.key === "Computer_Code") {
                    val = tx.Computer_Code || "--";
                } else if (col.key === "Computer_SN") {
                    val = tx.Computer_SN || "--";
                } else if (col.key === "Computer_App_Version") {
                    val = tx.Computer_App_Version || "--";
                } else if (col.key === "Status") {
                    val = tx.Computer_IsActive ? "ACTIVE" : "INACTIVE";
                    cell.font = {
                        name: "Times New Roman",
                        size: 9,
                        bold: true,
                        color: {
                            argb: tx.Computer_IsActive ? "008000" : "FF0000",
                        },
                    };
                }

                if (col.key !== "Status") {
                    styleCell(cell, "Times New Roman", 9, false, centerAlign);
                } else {
                    cell.alignment = centerAlign;
                    cell.border = {
                        top: { style: "thin" },
                        left: { style: "thin" },
                        bottom: { style: "thin" },
                        right: { style: "thin" },
                    };
                }
                cell.value = val;
                activeColIdx++;
            });
            dataRowIdx++;
        });

        if (transactions.length === 0) {
            ws.mergeCells(dataRowIdx, 1, dataRowIdx, activeCols.length);
            const emptyCell = ws.getCell(dataRowIdx, 1);
            emptyCell.value = "No data available";
            styleCell(emptyCell, "Times New Roman", 9, false, {
                horizontal: "center",
            });
        }

        await sendWorkbook(
            res,
            workbook,
            `Computer_Status_Report_${helperFunctions.getcurrentTimeStamp()}.xlsx`
        );
    }
);

export const generateGateStatusExcel = asyncHandler(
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
                FROM Master_Agency 
                WHERE SrNo = @agencyId OR Agency_ID = @agencyId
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
        const transactions = dataResult.recordset;

        // 3. Setup Workbook
        const workbook = new ExcelJS.Workbook();
        const ws = workbook.addWorksheet("Gate Status");

        const allColumns = [
            { key: "SrNo", header: "SR.", width: 5 },
            { key: "Status_DTM", header: "STATUS DATE / TIME", width: 20 },
            { key: "User_Name", header: "USER / OPERATOR", width: 20 },
            { key: "Gate_Code", header: "CODE", width: 12 },
            { key: "Gate_Name", header: "GATE NAME", width: 15 },
            { key: "Gate_Direction", header: "DIRECTION", width: 12 },
            { key: "Gate_SN", header: "GATE S/N", width: 20 },
            { key: "Gate_App_Version", header: "APP. VERSION", width: 15 },
            { key: "Status", header: "STATUS", width: 12 },
        ];

        const showCol = (key: string) =>
            !visibleCols || visibleCols.includes(key);
        const activeCols = allColumns.filter((c) => showCol(c.key));

        applyBrandingHeader(ws, agency, activeCols.length);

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

        applyReportTitle(
            ws,
            "GATE STATUS REPORT",
            generatedAt,
            activeCols.length
        );

        // Write empty / simple filters row
        applyFilters(ws, { fromDate: "ALL", toDate: "ALL" });

        // 4. Write Data Table Headers
        const headerRowIdx = 12;
        ws.getRow(headerRowIdx).height = 25;
        activeCols.forEach((col, cIdx) => {
            const cell = ws.getCell(headerRowIdx, cIdx + 1);
            cell.value = col.header;
            styleCell(
                cell,
                "Times New Roman",
                9,
                true,
                { horizontal: "center", vertical: "middle" },
                "E0E0E0"
            );
            ws.getColumn(cIdx + 1).width = col.width;
        });

        // 5. Write Data Rows
        let dataRowIdx = 13;
        transactions.forEach((tx: any, index: number) => {
            ws.getRow(dataRowIdx).height = 18;
            let activeColIdx = 1;

            activeCols.forEach((col) => {
                const cell = ws.getCell(dataRowIdx, activeColIdx);
                let val: any = "";

                if (col.key === "SrNo") {
                    val = index + 1;
                } else if (col.key === "Status_DTM") {
                    val = tx.Status_DTM
                        ? helperFunctions.formatDateTime(tx.Status_DTM)
                        : "--";
                } else if (col.key === "User_Name") {
                    val = tx.User_Name || "--";
                } else if (col.key === "Gate_Code") {
                    val = tx.Gate_Code || "--";
                } else if (col.key === "Gate_Name") {
                    val = tx.Gate_Name || "--";
                } else if (col.key === "Gate_Direction") {
                    val = tx.Gate_Direction || "--";
                } else if (col.key === "Gate_SN") {
                    val = tx.Gate_SN || "--";
                } else if (col.key === "Gate_App_Version") {
                    val = tx.Gate_App_Version || "--";
                } else if (col.key === "Status") {
                    val = tx.Gate_IsActive ? "ACTIVE" : "INACTIVE";
                    cell.font = {
                        name: "Times New Roman",
                        size: 9,
                        bold: true,
                        color: { argb: tx.Gate_IsActive ? "008000" : "FF0000" },
                    };
                }

                if (col.key !== "Status") {
                    styleCell(cell, "Times New Roman", 9, false, centerAlign);
                } else {
                    cell.alignment = centerAlign;
                    cell.border = {
                        top: { style: "thin" },
                        left: { style: "thin" },
                        bottom: { style: "thin" },
                        right: { style: "thin" },
                    };
                }
                cell.value = val;
                activeColIdx++;
            });
            dataRowIdx++;
        });

        if (transactions.length === 0) {
            ws.mergeCells(dataRowIdx, 1, dataRowIdx, activeCols.length);
            const emptyCell = ws.getCell(dataRowIdx, 1);
            emptyCell.value = "No data available";
            styleCell(emptyCell, "Times New Roman", 9, false, {
                horizontal: "center",
            });
        }

        await sendWorkbook(
            res,
            workbook,
            `Gate_Status_Report_${helperFunctions.getcurrentTimeStamp()}.xlsx`
        );
    }
);
