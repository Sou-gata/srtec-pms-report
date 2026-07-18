import { Request, Response } from "express";
import { poolPromise } from "../utils/dbConnect";
import ApiResponse from "../utils/ApiResponse";
import asyncHandler from "../utils/asyncHandler";
import helperFunctions from "../utils/helperFunctions";

const getTransactionReport = asyncHandler(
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
            page = 1,
            limit = 10,
            agencyId = 1,
            sortBy = "Entry_Gate_DTM",
            sortOrder = "DESC",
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

        const request = pool.request();

        let query = `
            SELECT 
                a.[SrNo],
                a.[SQL_DTM],
                a.[Agency_ID],
                a.[Transaction_ID],
                a.[Direction],
                a.[Vehicle_ID],
                b.[Vehicle_CODE],
                b.[Vehicle_TYPE],
                eg.[Gate_Code] AS Entry_Gate_Code,
                eg.[Gate_Name] AS Entry_Gate_Name,
                xg.[Gate_Code] AS Exit_Gate_Code,
                xg.[Gate_Name] AS Exit_Gate_Name,
                a.[Vehicle_No],
                a.[Mobile_No],
                a.[Transporter_Name],
                a.[Card_SN],
                a.[Entry_Gate_ID],
                a.[Entry_Gate_UID],
                a.[Entry_Gate_DTM],
                a.[Exit_Gate_ID],
                a.[Exit_Gate_UID],
                a.[Exit_Gate_DTM],
                a.[Parking_Time],
                a.[Parking_Amount],
                a.[Night_Count],
                a.[Night_Amount],
                a.[C_GST_Amount],
                a.[S_GST_Amount],
                a.[Round_Off],
                a.[Total_Amount],
                ${process.env.TRANSACTION_TYPE !== "false" ? "a.[Transaction_Type]" : "NULL AS [Transaction_Type]"},
                a.[Remark],
                a.[Remarks] AS [Comment],
                u.[User_ID],
                u.[User_Name],
                u.[User_LoginID],
                ut.[User_Rights]
            FROM [Data_Transaction] a
            LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
            LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
            LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
            LEFT JOIN [Master_User] u ON a.Entry_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
            LEFT JOIN [Master_User_Type] ut ON u.User_Type = ut.User_Type
            WHERE a.Agency_ID = @agencyId
            AND a.[Vehicle_No] != '--'
        `;

        let countQuery = `
            SELECT COUNT(*) as total, ISNULL(SUM(a.Total_Amount), 0) as totalAmountSum
            FROM [Data_Transaction] a
            LEFT JOIN [Master_User] u ON a.Entry_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
            LEFT JOIN [Master_User_Type] ut ON u.User_Type = ut.User_Type
            WHERE a.Agency_ID = @agencyId
            `;

        request.input("agencyId", agencyId);

        if (isEntry && isExit) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                countQuery += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                countQuery += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                countQuery += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                countQuery += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        } else if (isEntry) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                countQuery += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                countQuery += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
        } else if (isExit) {
            if (exitFromDate) {
                query += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                countQuery += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                request.input("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                query += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                countQuery += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                request.input("exitToDate", exitToDate);
            }
        }

        if (entryGate) {
            query += ` AND a.Entry_Gate_ID = @entryGate`;
            countQuery += ` AND a.Entry_Gate_ID = @entryGate`;
            request.input("entryGate", entryGate);
        }

        if (exitGate) {
            query += ` AND a.Exit_Gate_ID = @exitGate`;
            countQuery += ` AND a.Exit_Gate_ID = @exitGate`;
            request.input("exitGate", exitGate);
        }

        if (vehicleType) {
            query += ` AND a.Vehicle_ID = @vehicleType`;
            countQuery += ` AND a.Vehicle_ID = @vehicleType`;
            request.input("vehicleType", vehicleType);
        }

        if (operator) {
            query += ` AND a.Entry_Gate_UID = @operator`;
            countQuery += ` AND a.Entry_Gate_UID = @operator`;
            request.input("operator", operator);
        }

        if (vehicleNo) {
            query += ` AND a.Vehicle_No LIKE @vehicleNo`;
            countQuery += ` AND a.Vehicle_No LIKE @vehicleNo`;
            request.input("vehicleNo", `%${vehicleNo}%`);
        }

        if (ticketNo) {
            query += ` AND a.Transaction_ID LIKE @ticketNo`;
            countQuery += ` AND a.Transaction_ID LIKE @ticketNo`;
            request.input("ticketNo", `%${ticketNo}%`);
        }

        if (paymentType && process.env.TRANSACTION_TYPE !== "false") {
            query += ` AND a.Transaction_Type = @paymentType`;
            countQuery += ` AND a.Transaction_Type = @paymentType`;
            request.input("paymentType", paymentType);
        }

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        // Map frontend column keys to database columns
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

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;`;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const countRequest = pool.request();
        countRequest.input("agencyId", agencyId);
        if (isEntry && isExit) {
            if (entryFromDate)
                countRequest.input("entryFromDate", entryFromDate);
            if (entryToDate) countRequest.input("entryToDate", entryToDate);
            if (exitFromDate) countRequest.input("exitFromDate", exitFromDate);
            if (exitToDate) countRequest.input("exitToDate", exitToDate);
        } else if (isEntry) {
            if (entryFromDate)
                countRequest.input("entryFromDate", entryFromDate);
            if (entryToDate) countRequest.input("entryToDate", entryToDate);
        } else if (isExit) {
            if (exitFromDate) countRequest.input("exitFromDate", exitFromDate);
            if (exitToDate) countRequest.input("exitToDate", exitToDate);
        }
        if (entryGate) countRequest.input("entryGate", entryGate);
        if (exitGate) countRequest.input("exitGate", exitGate);
        if (vehicleType) countRequest.input("vehicleType", vehicleType);
        if (operator) countRequest.input("operator", operator);
        if (vehicleNo) countRequest.input("vehicleNo", `%${vehicleNo}%`);
        if (ticketNo) countRequest.input("ticketNo", `%${ticketNo}%`);
        if (paymentType && process.env.TRANSACTION_TYPE !== "false")
            countRequest.input("paymentType", paymentType);

        const [dataResult, countResult] = await Promise.all([
            request.query(query),
            countRequest.query(countQuery),
        ]);

        const total = countResult.recordset[0].total;
        const totalAmountSum = countResult.recordset[0].totalAmountSum || 0;
        const totalPages = Math.ceil(total / limitNum);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                totalAmount: totalAmountSum,
                pagination: {
                    currentPage: pageNum,
                    totalPages,
                    totalItems: total,
                    itemsPerPage: limitNum,
                },
            },
            "Transaction details fetched successfully"
        ).send(res);
    }
);

const getVehicleInfoReport = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            entryChecked,
            entryFromDate: rawEntryFromDate,
            entryToDate: rawEntryToDate,
            entryGate,
            vehicleType,
            operator,
            vehicleNo,
            ticketNo,
            page = 1,
            limit = 10,
            agencyId = 1,
            sortBy = "Entry_Gate_DTM",
            sortOrder = "DESC",
        } = req.query;

        const isEntry = entryChecked === "true";

        const entryFromDate = helperFunctions.parseToLocalSQLDate(
            rawEntryFromDate as string
        );
        const entryToDate = helperFunctions.parseToLocalSQLDate(
            rawEntryToDate as string
        );

        const pool = await poolPromise;
        const request = pool.request();

        let query = `
        SELECT 
            a.[SrNo],
            a.[SQL_DTM],
            a.[Agency_ID],
            a.[Transaction_ID],
            a.[Direction],
            a.[Vehicle_ID],
            b.[Vehicle_CODE],
            b.[Vehicle_TYPE],
            eg.[Gate_Code] AS Entry_Gate_Code,
            eg.[Gate_Name] AS Entry_Gate_Name,
            xg.[Gate_Code] AS Exit_Gate_Code,
            xg.[Gate_Name] AS Exit_Gate_Name,
            a.[Vehicle_No],
            a.[Mobile_No],
            a.[Transporter_Name],
            a.[Card_SN],
            a.[Entry_Gate_ID],
            a.[Entry_Gate_UID],
            a.[Entry_Gate_DTM],
            a.[Exit_Gate_ID],
            a.[Exit_Gate_UID],
            a.[Exit_Gate_DTM],
            a.[Parking_Time],
            a.[Parking_Amount],
            a.[Night_Count],
            a.[Night_Amount],
            a.[C_GST_Amount],
            a.[S_GST_Amount],
            a.[Round_Off],
            a.[Total_Amount],
            ${process.env.TRANSACTION_TYPE !== "false" ? "a.[Transaction_Type]" : "NULL AS [Transaction_Type]"},
            a.[Remark],
            a.[Remarks] AS [Comment],
            u.[User_ID],
            u.[User_Name],
            u.[User_LoginID],
            ut.[User_Rights]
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

        let countQuery = `
        SELECT COUNT(*) as total, ISNULL(SUM(a.Total_Amount), 0) as totalAmountSum
        FROM [Data_Transaction] a
        INNER JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        LEFT JOIN [Master_User] u ON a.Entry_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
        LEFT JOIN [Master_User_Type] ut ON u.User_Type = ut.User_Type
        WHERE a.Agency_ID = @agencyId
            AND a.Direction = 0
            AND a.Vehicle_No != '--'
            AND b.IsActive = 1
    `;

        request.input("agencyId", agencyId);

        if (isEntry) {
            if (entryFromDate) {
                query += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                countQuery += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                request.input("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                query += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                countQuery += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                request.input("entryToDate", entryToDate);
            }
        }

        if (entryGate) {
            query += ` AND a.Entry_Gate_ID = @entryGate`;
            countQuery += ` AND a.Entry_Gate_ID = @entryGate`;
            request.input("entryGate", entryGate);
        }

        if (vehicleType) {
            query += ` AND a.Vehicle_ID = @vehicleType`;
            countQuery += ` AND a.Vehicle_ID = @vehicleType`;
            request.input("vehicleType", vehicleType);
        }

        if (operator) {
            query += ` AND a.Entry_Gate_UID = @operator`;
            countQuery += ` AND a.Entry_Gate_UID = @operator`;
            request.input("operator", operator);
        }

        if (vehicleNo) {
            query += ` AND a.Vehicle_No LIKE @vehicleNo`;
            countQuery += ` AND a.Vehicle_No LIKE @vehicleNo`;
            request.input("vehicleNo", `%${vehicleNo}%`);
        }

        if (ticketNo) {
            query += ` AND a.Transaction_ID LIKE @ticketNo`;
            countQuery += ` AND a.Transaction_ID LIKE @ticketNo`;
            request.input("ticketNo", `%${ticketNo}%`);
        }

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const sortableColumns: { [key: string]: string } = {
            Vehicle_TYPE: "b.Vehicle_TYPE",
            Entry_Gate_DTM: "a.Entry_Gate_DTM",
            Total_Amount: "a.Total_Amount",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "a.SQL_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;`;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const countRequest = pool.request();
        countRequest.input("agencyId", agencyId);
        if (isEntry) {
            if (entryFromDate)
                countRequest.input("entryFromDate", entryFromDate);
            if (entryToDate) countRequest.input("entryToDate", entryToDate);
        }
        if (entryGate) countRequest.input("entryGate", entryGate);
        if (vehicleType) countRequest.input("vehicleType", vehicleType);
        if (operator) countRequest.input("operator", operator);
        if (vehicleNo) countRequest.input("vehicleNo", `%${vehicleNo}%`);
        if (ticketNo) countRequest.input("ticketNo", `%${ticketNo}%`);

        const [dataResult, countResult] = await Promise.all([
            request.query(query),
            countRequest.query(countQuery),
        ]);

        const total = countResult.recordset[0].total;
        const totalAmountSum = countResult.recordset[0].totalAmountSum || 0;
        const totalPages = Math.ceil(total / limitNum);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                totalAmount: totalAmountSum,
                pagination: {
                    currentPage: pageNum,
                    totalPages,
                    totalItems: total,
                    itemsPerPage: limitNum,
                },
            },
            "Vehicle info fetched successfully"
        ).send(res);
    }
);

const getGateWiseCollectionReport = asyncHandler(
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
            page = 1,
            limit = 5,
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
        const request = pool.request();

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 5;
        const offset = (pageNum - 1) * limitNum;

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

        // 1. Get total count of unique dates
        const countQuery = `
        SELECT COUNT(DISTINCT CAST(a.Exit_Gate_DTM AS DATE)) as totalDates
        FROM [Data_Transaction] a
        ${filterClause}
    `;

        // 2. Get the paginated unique dates
        const datesQuery = `
        SELECT DISTINCT CAST(a.Exit_Gate_DTM AS DATE) as CollectionDate
        FROM [Data_Transaction] a
        ${filterClause}
        ORDER BY CollectionDate ASC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const [countResult, datesResult] = await Promise.all([
            request.query(countQuery),
            request.query(datesQuery),
        ]);

        const totalDates = countResult.recordset[0].totalDates;
        const targetDates = datesResult.recordset.map(
            (r: any) => new Date(r.CollectionDate).toISOString().split("T")[0]
        );

        if (targetDates.length === 0) {
            return new ApiResponse(
                200,
                {
                    data: [],
                    pagination: {
                        currentPage: pageNum,
                        totalPages: 0,
                        totalItems: 0,
                    },
                },
                "No data found"
            ).send(res);
        }

        // 3. Get transactions for the targeted dates
        const dataRequest = pool.request();
        dataRequest.input("agencyId", agencyId);
        if (isEntry && isExit) {
            if (entryFromDate)
                dataRequest.input("entryFromDate", entryFromDate);
            if (entryToDate) dataRequest.input("entryToDate", entryToDate);
            if (exitFromDate) dataRequest.input("exitFromDate", exitFromDate);
            if (exitToDate) dataRequest.input("exitToDate", exitToDate);
        } else if (isEntry) {
            if (entryFromDate)
                dataRequest.input("entryFromDate", entryFromDate);
            if (entryToDate) dataRequest.input("entryToDate", entryToDate);
        } else if (isExit) {
            if (exitFromDate) dataRequest.input("exitFromDate", exitFromDate);
            if (exitToDate) dataRequest.input("exitToDate", exitToDate);
        }
        if (entryGate) dataRequest.input("entryGate", entryGate);
        if (exitGate) dataRequest.input("exitGate", exitGate);
        if (vehicleType) dataRequest.input("vehicleType", vehicleType);
        if (operator) dataRequest.input("operator", operator);
        if (vehicleNo) dataRequest.input("vehicleNo", `%${vehicleNo}%`);
        if (ticketNo) dataRequest.input("ticketNo", `%${ticketNo}%`);
        if (paymentType && process.env.TRANSACTION_TYPE !== "false")
            dataRequest.input("paymentType", paymentType);

        // We can't easily pass an array to SQL, so we'll use a dynamic IN clause or just filter by date range
        // Since we have the min and max date from our paginated list, we can filter by that range
        const minDate = targetDates[0];
        const maxDate = targetDates[targetDates.length - 1];
        dataRequest.input("minDate", minDate);
        dataRequest.input("maxDate", maxDate);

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
        AND CAST(a.Exit_Gate_DTM AS DATE) BETWEEN @minDate AND @maxDate
        ORDER BY CAST(a.Exit_Gate_DTM AS DATE) ASC, xg.Gate_Name, u.User_Name, a.Exit_Gate_DTM ASC
    `;

        const dataResult = await dataRequest.query(mainQuery);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                pagination: {
                    currentPage: pageNum,
                    totalPages: Math.ceil(totalDates / limitNum),
                    totalItems: totalDates,
                },
            },
            "Gate wise collection report fetched successfully"
        ).send(res);
    }
);

const getGateWiseSummaryReport = asyncHandler(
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
            page = 1,
            limit = 5,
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
        const request = pool.request();

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 5;
        const offset = (pageNum - 1) * limitNum;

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

        // 1. Get total count of unique dates
        const countQuery = `
        SELECT COUNT(DISTINCT CAST(a.Exit_Gate_DTM AS DATE)) as totalDates
        FROM [Data_Transaction] a
        ${filterClause}
    `;

        // 2. Get the paginated unique dates
        const datesQuery = `
        SELECT DISTINCT CAST(a.Exit_Gate_DTM AS DATE) as CollectionDate
        FROM [Data_Transaction] a
        ${filterClause}
        ORDER BY CollectionDate ASC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const [countResult, datesResult] = await Promise.all([
            request.query(countQuery),
            request.query(datesQuery),
        ]);

        const totalDates = countResult.recordset[0].totalDates;
        const targetDates = datesResult.recordset.map(
            (r: any) => new Date(r.CollectionDate).toISOString().split("T")[0]
        );

        if (targetDates.length === 0) {
            return new ApiResponse(
                200,
                {
                    data: [],
                    pagination: {
                        currentPage: pageNum,
                        totalPages: 0,
                        totalItems: 0,
                    },
                },
                "No data found"
            ).send(res);
        }

        // 3. Get transactions for the targeted dates
        const dataRequest = pool.request();
        dataRequest.input("agencyId", agencyId);
        if (isEntry && isExit) {
            if (entryFromDate)
                dataRequest.input("entryFromDate", entryFromDate);
            if (entryToDate) dataRequest.input("entryToDate", entryToDate);
            if (exitFromDate) dataRequest.input("exitFromDate", exitFromDate);
            if (exitToDate) dataRequest.input("exitToDate", exitToDate);
        } else if (isEntry) {
            if (entryFromDate)
                dataRequest.input("entryFromDate", entryFromDate);
            if (entryToDate) dataRequest.input("entryToDate", entryToDate);
        } else if (isExit) {
            if (exitFromDate) dataRequest.input("exitFromDate", exitFromDate);
            if (exitToDate) dataRequest.input("exitToDate", exitToDate);
        }
        if (entryGate) dataRequest.input("entryGate", entryGate);
        if (exitGate) dataRequest.input("exitGate", exitGate);
        if (vehicleType) dataRequest.input("vehicleType", vehicleType);
        if (operator) dataRequest.input("operator", operator);
        if (vehicleNo) dataRequest.input("vehicleNo", `%${vehicleNo}%`);
        if (ticketNo) dataRequest.input("ticketNo", `%${ticketNo}%`);
        if (paymentType && process.env.TRANSACTION_TYPE !== "false")
            dataRequest.input("paymentType", paymentType);

        const minDate = targetDates[0];
        const maxDate = targetDates[targetDates.length - 1];
        dataRequest.input("minDate", minDate);
        dataRequest.input("maxDate", maxDate);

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
            a.[Night_Count],
            a.[Night_Amount],
            (ISNULL(a.[C_GST_Amount], 0) + ISNULL(a.[S_GST_Amount], 0)) AS Tax_Amount,
            a.[Round_Off],
            a.[Total_Amount],
            ${process.env.TRANSACTION_TYPE !== "false" ? "a.[Transaction_Type]" : "NULL AS [Transaction_Type]"},
            u.[User_Name] AS Operator_Name
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        LEFT JOIN [Master_Gate] eg ON a.Entry_Gate_ID = eg.Gate_ID AND a.Agency_ID = eg.Agency_ID
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        LEFT JOIN [Master_User] u ON a.Exit_Gate_UID = u.User_ID AND a.Agency_ID = u.Agency_ID
        ${filterClause}
        AND CAST(a.Exit_Gate_DTM AS DATE) BETWEEN @minDate AND @maxDate
        ORDER BY CAST(a.Exit_Gate_DTM AS DATE) ASC, xg.Gate_Name, u.User_Name, b.Vehicle_TYPE, a.Exit_Gate_DTM ASC
    `;

        const dataResult = await dataRequest.query(mainQuery);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                pagination: {
                    currentPage: pageNum,
                    totalPages: Math.ceil(totalDates / limitNum),
                    totalItems: totalDates,
                },
            },
            "Gate wise summary report fetched successfully"
        ).send(res);
    }
);

const getComputerStatusReport = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            page = 1,
            limit = 10,
            agencyId = 1,
            sortBy = "Status_DTM",
            sortOrder = "DESC",
        } = req.query;

        const pool = await poolPromise;
        const request = pool.request();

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

        let countQuery = `
        SELECT COUNT(*) as total
        FROM [Data_Status_Computer] ds
        INNER JOIN [Master_Computer] mc ON ds.[Computer_SN] = mc.[Computer_SN]
        INNER JOIN [Master_User] mu ON ds.[User_ID] = mu.[User_ID]
        INNER JOIN [Master_User_Type] mut ON mu.[User_Type] = mut.[User_Type]
        WHERE ds.[Agency_ID] = @agencyId
        AND mu.[Agency_ID] = @agencyId
    `;

        request.input("agencyId", agencyId);

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        // Map frontend column keys to database columns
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

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;`;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const countRequest = pool.request();
        countRequest.input("agencyId", agencyId);

        const [dataResult, countResult] = await Promise.all([
            request.query(query),
            countRequest.query(countQuery),
        ]);

        const total = countResult.recordset[0].total;
        const totalPages = Math.ceil(total / limitNum);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                pagination: {
                    currentPage: pageNum,
                    totalPages,
                    totalItems: total,
                    itemsPerPage: limitNum,
                },
            },
            "Computer status report fetched successfully"
        ).send(res);
    }
);

const getGateStatusReport = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            page = 1,
            limit = 10,
            agencyId = 1,
            sortBy = "Status_DTM",
            sortOrder = "DESC",
        } = req.query;

        const pool = await poolPromise;
        const request = pool.request();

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
            mu.[User_Name]
        FROM [Master_Gate] mg
        LEFT JOIN [Data_Status_Gate] dsg ON dsg.[Gate_ID] = mg.[Gate_ID]
        LEFT JOIN [Master_User] mu ON dsg.[User_ID] = mu.[User_ID] AND mu.[Agency_ID] = mg.[Agency_ID]
        WHERE mg.[Agency_ID] = @agencyId
    `;

        let countQuery = `
        SELECT COUNT(*) as total
        FROM [Master_Gate] mg
        LEFT JOIN [Data_Status_Gate] dsg ON dsg.[Gate_ID] = mg.[Gate_ID]
        WHERE mg.[Agency_ID] = @agencyId
    `;

        request.input("agencyId", agencyId);

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        // Map frontend column keys to database columns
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

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;`;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const countRequest = pool.request();
        countRequest.input("agencyId", agencyId);

        const [dataResult, countResult] = await Promise.all([
            request.query(query),
            countRequest.query(countQuery),
        ]);

        const total = countResult.recordset[0].total;
        const totalPages = Math.ceil(total / limitNum);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                pagination: {
                    currentPage: pageNum,
                    totalPages,
                    totalItems: total,
                    itemsPerPage: limitNum,
                },
            },
            "Gate status report fetched successfully"
        ).send(res);
    }
);

const getGateUserReport = asyncHandler(async (req: Request, res: Response) => {
    const {
        fromDate: rawFromDate,
        toDate: rawToDate,
        gate,
        operator,
        transactionType,
        page = 1,
        limit = 10,
        agencyId = 1,
        sortBy = "LogIn_DTM",
        sortOrder = "DESC",
    } = req.query;

    const fromDate = helperFunctions.parseToLocalSQLDate(rawFromDate as string);
    const toDate = helperFunctions.parseToLocalSQLDate(rawToDate as string);

    const pool = await poolPromise;
    const request = pool.request();

    let query = `
        SELECT 
            lg.[SrNo],
            lg.[LogIn_DTM],
            lg.[LogOut_DTM],
            lg.[Agency_ID],
            lg.[User_ID],
            lg.[Gate_ID],
            lg.[Gate_App_Version],
            lg.[Gate_Direction],
            g.[Gate_Code],
            g.[Gate_Name],
            g.[Gate_SN],
            g.[IsActive],
            u.[User_Name],
            CONVERT(VARCHAR(8), DATEADD(SECOND, DATEDIFF(SECOND, lg.[LogIn_DTM], ISNULL(lg.[LogOut_DTM], GETDATE())), 0), 108) AS Session_Duration
        FROM [Data_Login_Gate] lg
        INNER JOIN [Master_Gate] g ON lg.Gate_ID = g.Gate_ID AND lg.Agency_ID = g.Agency_ID
        LEFT JOIN [Master_User] u ON lg.User_ID = u.User_ID AND lg.Agency_ID = u.Agency_ID
        WHERE lg.Agency_ID = @agencyId
    `;

    let countQuery = `
        SELECT COUNT(*) as total
        FROM [Data_Login_Gate] lg
        INNER JOIN [Master_Gate] g ON lg.Gate_ID = g.Gate_ID AND lg.Agency_ID = g.Agency_ID
        LEFT JOIN [Master_User] u ON lg.User_ID = u.User_ID AND lg.Agency_ID = u.Agency_ID
        WHERE lg.Agency_ID = @agencyId
    `;

    request.input("agencyId", agencyId);

    if (transactionType === "entry-only") {
        if (fromDate) {
            query += ` AND lg.LogIn_DTM >= @fromDate`;
            countQuery += ` AND lg.LogIn_DTM >= @fromDate`;
            request.input("fromDate", fromDate);
        }
        if (toDate) {
            query += ` AND lg.LogIn_DTM <= @toDate`;
            countQuery += ` AND lg.LogIn_DTM <= @toDate`;
            request.input("toDate", toDate);
        }
    } else if (transactionType === "exit-only") {
        if (fromDate) {
            query += ` AND lg.LogOut_DTM >= @fromDate`;
            countQuery += ` AND lg.LogOut_DTM >= @fromDate`;
            request.input("fromDate", fromDate);
        }
        if (toDate) {
            query += ` AND lg.LogOut_DTM <= @toDate`;
            countQuery += ` AND lg.LogOut_DTM <= @toDate`;
            request.input("toDate", toDate);
        }
    } else if (transactionType === "entry-exit") {
        if (fromDate && toDate) {
            query += ` AND ((lg.LogIn_DTM >= @fromDate AND lg.LogIn_DTM <= @toDate) OR (lg.LogOut_DTM >= @fromDate AND lg.LogOut_DTM <= @toDate))`;
            countQuery += ` AND ((lg.LogIn_DTM >= @fromDate AND lg.LogIn_DTM <= @toDate) OR (lg.LogOut_DTM >= @fromDate AND lg.LogOut_DTM <= @toDate))`;
            request.input("fromDate", fromDate);
            request.input("toDate", toDate);
        } else if (fromDate) {
            query += ` AND (lg.LogIn_DTM >= @fromDate OR lg.LogOut_DTM >= @fromDate)`;
            countQuery += ` AND (lg.LogIn_DTM >= @fromDate OR lg.LogOut_DTM >= @fromDate)`;
            request.input("fromDate", fromDate);
        } else if (toDate) {
            query += ` AND (lg.LogIn_DTM <= @toDate OR lg.LogOut_DTM <= @toDate)`;
            countQuery += ` AND (lg.LogIn_DTM <= @toDate OR lg.LogOut_DTM <= @toDate)`;
            request.input("toDate", toDate);
        }
    } else {
        if (fromDate) {
            query += ` AND lg.LogIn_DTM >= @fromDate`;
            countQuery += ` AND lg.LogIn_DTM >= @fromDate`;
            request.input("fromDate", fromDate);
        }
        if (toDate) {
            query += ` AND lg.LogIn_DTM <= @toDate`;
            countQuery += ` AND lg.LogIn_DTM <= @toDate`;
            request.input("toDate", toDate);
        }
    }

    if (gate) {
        query += ` AND lg.Gate_ID = @gate`;
        countQuery += ` AND lg.Gate_ID = @gate`;
        request.input("gate", gate);
    }

    if (operator) {
        query += ` AND lg.User_ID = @operator`;
        countQuery += ` AND lg.User_ID = @operator`;
        request.input("operator", operator);
    }

    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    // Map frontend column keys to database columns
    const sortableColumns: { [key: string]: string } = {
        LogIn_DTM: "lg.LogIn_DTM",
        LogOut_DTM: "lg.LogOut_DTM",
        User_Name: "u.User_Name",
        Gate_Code: "g.Gate_Code",
        Gate_Name: "g.Gate_Name",
        Gate_Direction: "lg.Gate_Direction",
        Gate_SN: "g.Gate_SN",
        Gate_App_Version: "lg.Gate_App_Version",
    };

    const validatedSortBy = sortableColumns[sortBy as string] || "lg.LogIn_DTM";
    const validatedSortOrder =
        (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

    query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;`;

    request.input("offset", offset);
    request.input("limit", limitNum);

    const countRequest = pool.request();
    countRequest.input("agencyId", agencyId);
    if (fromDate) countRequest.input("fromDate", fromDate);
    if (toDate) countRequest.input("toDate", toDate);
    if (gate) countRequest.input("gate", gate);
    if (operator) countRequest.input("operator", operator);

    const [dataResult, countResult] = await Promise.all([
        request.query(query),
        countRequest.query(countQuery),
    ]);

    const total = countResult.recordset[0].total;
    const totalPages = Math.ceil(total / limitNum);

    new ApiResponse(
        200,
        {
            data: dataResult.recordset,
            pagination: {
                currentPage: pageNum,
                totalPages,
                totalItems: total,
                itemsPerPage: limitNum,
            },
        },
        "Gate user report fetched successfully"
    ).send(res);
});

const getComputerUserReport = asyncHandler(
    async (req: Request, res: Response) => {
        const {
            fromDate: rawFromDate,
            toDate: rawToDate,
            computer,
            operator,
            transactionType,
            page = 1,
            limit = 10,
            agencyId = 1,
            sortBy = "LogIn_DTM",
            sortOrder = "DESC",
        } = req.query;

        const fromDate = helperFunctions.parseToLocalSQLDate(
            rawFromDate as string
        );
        const toDate = helperFunctions.parseToLocalSQLDate(rawToDate as string);

        const pool = await poolPromise;
        const request = pool.request();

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
            -- Duration in HH:MM:SS
            CONVERT(VARCHAR(8), DATEADD(SECOND, DATEDIFF(SECOND, lg.[LogIn_DTM], ISNULL(lg.[LogOut_DTM], GETDATE())), 0), 108) AS Session_Duration
        FROM [Data_Login_Computer] lg
        INNER JOIN [Master_Computer] mc ON lg.Computer_ID = mc.Computer_ID AND lg.Agency_ID = mc.Agency_ID
        LEFT JOIN [Master_User] u ON lg.User_ID = u.User_ID AND lg.Agency_ID = u.Agency_ID
        WHERE lg.Agency_ID = @agencyId
    `;

        let countQuery = `
        SELECT COUNT(*) as total
        FROM [Data_Login_Computer] lg
        INNER JOIN [Master_Computer] mc ON lg.Computer_ID = mc.Computer_ID AND lg.Agency_ID = mc.Agency_ID
        LEFT JOIN [Master_User] u ON lg.User_ID = u.User_ID AND lg.Agency_ID = u.Agency_ID
        WHERE lg.Agency_ID = @agencyId
    `;

        request.input("agencyId", agencyId);

        if (transactionType === "entry-only") {
            if (fromDate) {
                query += ` AND lg.LogIn_DTM >= @fromDate`;
                countQuery += ` AND lg.LogIn_DTM >= @fromDate`;
                request.input("fromDate", fromDate);
            }
            if (toDate) {
                query += ` AND lg.LogIn_DTM <= @toDate`;
                countQuery += ` AND lg.LogIn_DTM <= @toDate`;
                request.input("toDate", toDate);
            }
        } else if (transactionType === "exit-only") {
            if (fromDate) {
                query += ` AND lg.LogOut_DTM >= @fromDate`;
                countQuery += ` AND lg.LogOut_DTM >= @fromDate`;
                request.input("fromDate", fromDate);
            }
            if (toDate) {
                query += ` AND lg.LogOut_DTM <= @toDate`;
                countQuery += ` AND lg.LogOut_DTM <= @toDate`;
                request.input("toDate", toDate);
            }
        } else if (transactionType === "entry-exit") {
            if (fromDate && toDate) {
                query += ` AND ((lg.LogIn_DTM >= @fromDate AND lg.LogIn_DTM <= @toDate) OR (lg.LogOut_DTM >= @fromDate AND lg.LogOut_DTM <= @toDate))`;
                countQuery += ` AND ((lg.LogIn_DTM >= @fromDate AND lg.LogIn_DTM <= @toDate) OR (lg.LogOut_DTM >= @fromDate AND lg.LogOut_DTM <= @toDate))`;
                request.input("fromDate", fromDate);
                request.input("toDate", toDate);
            } else if (fromDate) {
                query += ` AND (lg.LogIn_DTM >= @fromDate OR lg.LogOut_DTM >= @fromDate)`;
                countQuery += ` AND (lg.LogIn_DTM >= @fromDate OR lg.LogOut_DTM >= @fromDate)`;
                request.input("fromDate", fromDate);
            } else if (toDate) {
                query += ` AND (lg.LogIn_DTM <= @toDate OR lg.LogOut_DTM <= @toDate)`;
                countQuery += ` AND (lg.LogIn_DTM <= @toDate OR lg.LogOut_DTM <= @toDate)`;
                request.input("toDate", toDate);
            }
        } else {
            if (fromDate) {
                query += ` AND lg.LogIn_DTM >= @fromDate`;
                countQuery += ` AND lg.LogIn_DTM >= @fromDate`;
                request.input("fromDate", fromDate);
            }
            if (toDate) {
                query += ` AND lg.LogIn_DTM <= @toDate`;
                countQuery += ` AND lg.LogIn_DTM <= @toDate`;
                request.input("toDate", toDate);
            }
        }

        if (computer) {
            query += ` AND lg.Computer_ID = @computer`;
            countQuery += ` AND lg.Computer_ID = @computer`;
            request.input("computer", computer);
        }

        if (operator) {
            query += ` AND lg.User_ID = @operator`;
            countQuery += ` AND lg.User_ID = @operator`;
            request.input("operator", operator);
        }

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        // Map frontend column keys to database columns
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

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;`;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const countRequest = pool.request();
        countRequest.input("agencyId", agencyId);
        if (fromDate) countRequest.input("fromDate", fromDate);
        if (toDate) countRequest.input("toDate", toDate);
        if (computer) countRequest.input("computer", computer);
        if (operator) countRequest.input("operator", operator);

        const [dataResult, countResult] = await Promise.all([
            request.query(query),
            countRequest.query(countQuery),
        ]);

        const total = countResult.recordset[0].total;
        const totalPages = Math.ceil(total / limitNum);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                pagination: {
                    currentPage: pageNum,
                    totalPages,
                    totalItems: total,
                    itemsPerPage: limitNum,
                },
            },
            "Computer user report fetched successfully"
        ).send(res);
    }
);

const getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
    let {
        agencyId = 1,
        startDate,
        endDate,
    } = req.query as { agencyId?: any; startDate?: string; endDate?: string };
    const pool = await poolPromise;

    if (!startDate || !endDate) {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = (now.getMonth() + 1).toString().padStart(2, "0");
        const dd = now.getDate().toString().padStart(2, "0");

        if (!startDate) {
            startDate = `${yyyy}-${mm}-${dd} 00:00:00`;
        }
        if (!endDate) {
            const hh = now.getHours().toString().padStart(2, "0");
            const min = now.getMinutes().toString().padStart(2, "0");
            const ss = now.getSeconds().toString().padStart(2, "0");
            endDate = `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
        }
    }
    const request = pool.request();
    request.input("agencyId", agencyId);
    request.input(
        "startDate",
        typeof startDate === "string" ? new Date(startDate) : startDate
    );
    request.input(
        "endDate",
        typeof endDate === "string" ? new Date(endDate) : endDate
    );

    let dateFilterEntry =
        "a.Entry_Gate_DTM >= @startDate AND a.Entry_Gate_DTM <= @endDate";
    let dateFilterEntryNoAlias =
        "Entry_Gate_DTM >= @startDate AND Entry_Gate_DTM <= @endDate";

    let dateFilterExit =
        "a.Exit_Gate_DTM >= @startDate AND a.Exit_Gate_DTM <= @endDate";
    let dateFilterExitNoAlias =
        "Exit_Gate_DTM >= @startDate AND Exit_Gate_DTM <= @endDate";

    let weekFilterEntry =
        "a.Entry_Gate_DTM >= DATEADD(day, -6, CAST(@endDate AS DATE)) AND a.Entry_Gate_DTM <= @endDate";
    let weekFilterEntryNoAlias =
        "Entry_Gate_DTM >= DATEADD(day, -6, CAST(@endDate AS DATE)) AND Entry_Gate_DTM <= @endDate";

    let weekFilterExit =
        "a.Exit_Gate_DTM >= DATEADD(day, -6, CAST(@endDate AS DATE)) AND a.Exit_Gate_DTM <= @endDate";
    let weekFilterExitNoAlias =
        "Exit_Gate_DTM >= DATEADD(day, -6, CAST(@endDate AS DATE)) AND Exit_Gate_DTM <= @endDate";

    let recentFilter = "AND a.Entry_Gate_DTM <= @endDate";

    const batchQuery = `
        -- 1. Today's stats
        SELECT 
            (SELECT COUNT(*) FROM [Data_Transaction] WHERE Agency_ID = @agencyId AND Vehicle_No != '--' AND ${dateFilterEntryNoAlias}) as totalTransactions,
            (SELECT ISNULL(SUM(Total_Amount), 0) FROM [Data_Transaction] WHERE Agency_ID = @agencyId AND Vehicle_No != '--' AND ${dateFilterExitNoAlias}) as totalRevenue;

        -- 2. Active gates count
        SELECT COUNT(*) as activeGates
        FROM [Master_Gate]
        WHERE Agency_ID = @agencyId AND IsActive = 1;

        -- 3. Active computers count
        SELECT COUNT(*) as activeComputers
        FROM [Master_Computer]
        WHERE Agency_ID = @agencyId AND IsActive = 1;

        -- Manual open transactions count
        SELECT COUNT(*) as manualOpen
        FROM [Data_Transaction]
        WHERE 
            Agency_ID = @agencyId 
            AND Transaction_Type = 'manual open' 
            AND ${dateFilterEntryNoAlias};

        -- 4a. Last 7 days transactions stats
        SELECT 
            CAST(Entry_Gate_DTM AS DATE) as date,
            COUNT(*) as transactions
        FROM [Data_Transaction]
        WHERE Agency_ID = @agencyId
        AND Vehicle_No != '--'
        AND ${weekFilterEntryNoAlias}
        GROUP BY CAST(Entry_Gate_DTM AS DATE);

        -- 4b. Last 7 days revenue stats
        SELECT 
            CAST(Exit_Gate_DTM AS DATE) as date,
            ISNULL(SUM(Total_Amount), 0) as revenue
        FROM [Data_Transaction]
        WHERE Agency_ID = @agencyId
        AND Vehicle_No != '--'
        AND ${weekFilterExitNoAlias}
        GROUP BY CAST(Exit_Gate_DTM AS DATE);

        -- 5. Recent 5 transactions
        SELECT TOP 5
            a.[Transaction_ID],
            a.[Vehicle_No],
            b.[Vehicle_TYPE],
            a.[Entry_Gate_DTM],
            a.[Exit_Gate_DTM],
            a.[Total_Amount]
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        WHERE a.Agency_ID = @agencyId
        AND a.[Vehicle_No] != '--'
        ${recentFilter}
        ORDER BY a.Entry_Gate_DTM DESC;

        -- 6. Vehicle type stats for today
        SELECT 
            ISNULL(b.[Vehicle_TYPE], 'Unknown') as vehicleType,
            COUNT(*) as count
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        WHERE a.Agency_ID = @agencyId
        AND ${dateFilterEntry}
        GROUP BY b.[Vehicle_TYPE]
        ORDER BY count DESC;

        -- 7. Vehicle trend over last 7 days
        SELECT 
            CAST(a.Entry_Gate_DTM AS DATE) as date,
            ISNULL(b.[Vehicle_TYPE], 'Unknown') as vehicleType,
            COUNT(*) as count
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Vehicle] b ON a.Vehicle_ID = b.Vehicle_ID AND a.Agency_ID = b.Agency_ID
        WHERE a.Agency_ID = @agencyId
        AND ${weekFilterEntry}
        GROUP BY CAST(a.Entry_Gate_DTM AS DATE), b.[Vehicle_TYPE]
        ORDER BY date ASC;

        -- 8. Gate wise stats for today
        SELECT 
            ISNULL(xg.[Gate_Name], 'In Premise') as gateName,
            ISNULL(SUM(a.Total_Amount), 0) as collection,
            COUNT(*) as transactions
        FROM [Data_Transaction] a
        LEFT JOIN [Master_Gate] xg ON a.Exit_Gate_ID = xg.Gate_ID AND a.Agency_ID = xg.Agency_ID
        WHERE a.Agency_ID = @agencyId
        AND ${dateFilterExit}
        GROUP BY xg.[Gate_Name]
        ORDER BY collection DESC;
    `;

    const result = await request.query(batchQuery);

    const [
        todayStatsResult,
        activeGatesResult,
        activeComputersResult,
        manualOpenResult,
        weeklyStatsResult,
        weeklyRevenueResult,
        recentTransactionsResult,
        vehicleStatsResult,
        vehicleTrendResult,
        gateStatsResult,
    ] = result.recordsets;

    const todayStats = todayStatsResult[0] || {
        totalTransactions: 0,
        totalRevenue: 0,
    };

    // Process vehicle trend data
    const rawVehicleTrend = vehicleTrendResult;
    const vehicleTrendMap = new Map();
    const vehicleTypes = new Set();

    rawVehicleTrend.forEach((row: any) => {
        const dateObj = new Date(row.date);
        const yyyy = dateObj.getUTCFullYear();
        const mm = (dateObj.getUTCMonth() + 1).toString().padStart(2, "0");
        const dd = dateObj.getUTCDate().toString().padStart(2, "0");
        const dateStr = `${yyyy}-${mm}-${dd}`;

        if (!vehicleTrendMap.has(dateStr)) {
            vehicleTrendMap.set(dateStr, { date: `${dateStr}T00:00:00.000Z` });
        }

        const entry = vehicleTrendMap.get(dateStr);
        entry[row.vehicleType] = Number(row.count);
        vehicleTypes.add(row.vehicleType);
    });

    // Build the last 7 days map in JS
    const weeklyStatsMap = new Map<
        string,
        { date: string; transactions: number; revenue: number }
    >();
    const localEndDate = new Date(endDate!);
    for (let i = 6; i >= 0; i--) {
        const d = new Date(localEndDate.getTime());
        d.setUTCDate(d.getUTCDate() - i);
        const yyyy = d.getUTCFullYear();
        const mm = (d.getUTCMonth() + 1).toString().padStart(2, "0");
        const dd = d.getUTCDate().toString().padStart(2, "0");
        const dateStr = `${yyyy}-${mm}-${dd}`;
        const utcDateStr = `${dateStr}T00:00:00.000Z`;
        weeklyStatsMap.set(dateStr, {
            date: utcDateStr,
            transactions: 0,
            revenue: 0,
        });
    }

    weeklyStatsResult.forEach((row: any) => {
        const d = new Date(row.date);
        const yyyy = d.getUTCFullYear();
        const mm = (d.getUTCMonth() + 1).toString().padStart(2, "0");
        const dd = d.getUTCDate().toString().padStart(2, "0");
        const dateStr = `${yyyy}-${mm}-${dd}`;
        const entry = weeklyStatsMap.get(dateStr);
        if (entry) {
            entry.transactions = Number(row.transactions) || 0;
        }
    });

    weeklyRevenueResult.forEach((row: any) => {
        const d = new Date(row.date);
        const yyyy = d.getUTCFullYear();
        const mm = (d.getUTCMonth() + 1).toString().padStart(2, "0");
        const dd = d.getUTCDate().toString().padStart(2, "0");
        const dateStr = `${yyyy}-${mm}-${dd}`;
        const entry = weeklyStatsMap.get(dateStr);
        if (entry) {
            entry.revenue = Number(row.revenue) || 0;
        }
    });

    const weeklyStats = Array.from(weeklyStatsMap.values());

    const data = {
        todayTransactions: Number(todayStats.totalTransactions) || 0,
        todayRevenue: Number(todayStats.totalRevenue) || 0,
        activeGates: Number(activeGatesResult[0]?.activeGates) || 0,
        activeComputers: Number(activeComputersResult[0]?.activeComputers) || 0,
        manualOpen: Number(manualOpenResult[0]?.manualOpen) || 0,
        weeklyStats,
        recentTransactions: recentTransactionsResult,
        vehicleStats: vehicleStatsResult.map((row: any) => ({
            vehicleType: row.vehicleType,
            count: Number(row.count) || 0,
        })),
        vehicleTrend: Array.from(vehicleTrendMap.values()),
        vehicleTypes: Array.from(vehicleTypes),
        gateStats: gateStatsResult.map((row: any) => ({
            gateName: row.gateName,
            collection: Number(row.collection) || 0,
            transactions: Number(row.transactions) || 0,
        })),
    };

    new ApiResponse(200, data, "Dashboard stats fetched successfully").send(
        res
    );
});

const getManualOpenReport = asyncHandler(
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
            page = 1,
            limit = 10,
            agencyId = 1,
            sortBy = "Entry_Gate_DTM",
            sortOrder = "DESC",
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
        const request = pool.request();
        const countRequest = pool.request();

        const addInput = (name: string, value: any) => {
            request.input(name, value);
            countRequest.input(name, value);
        };

        let filterClause = `
            WHERE a.Agency_ID = @agencyId
              AND a.Vehicle_No = '--'
              AND a.Transaction_Type = 'manual open'
        `;

        addInput("agencyId", agencyId);

        if (isEntry) {
            filterClause += ` AND a.Direction = 0 AND a.Exit_Gate_DTM IS NULL`;
            if (entryFromDate) {
                filterClause += ` AND a.Entry_Gate_DTM >= @entryFromDate`;
                addInput("entryFromDate", entryFromDate);
            }
            if (entryToDate) {
                filterClause += ` AND a.Entry_Gate_DTM <= @entryToDate`;
                addInput("entryToDate", entryToDate);
            }
        } else if (isExit) {
            filterClause += ` AND a.Direction = 1`;
            if (exitFromDate) {
                filterClause += ` AND a.Exit_Gate_DTM >= @exitFromDate`;
                addInput("exitFromDate", exitFromDate);
            }
            if (exitToDate) {
                filterClause += ` AND a.Exit_Gate_DTM <= @exitToDate`;
                addInput("exitToDate", exitToDate);
            }
        }

        if (entryGate) {
            filterClause += ` AND a.Entry_Gate_ID = @entryGate`;
            addInput("entryGate", entryGate);
        }

        if (exitGate) {
            filterClause += ` AND a.Exit_Gate_ID = @exitGate`;
            addInput("exitGate", exitGate);
        }

        let query = `
            SELECT 
                a.[SrNo],
                a.[SQL_DTM],
                a.[Agency_ID],
                a.[Transaction_ID],
                a.[Direction],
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

        let countQuery = `
        SELECT COUNT(*) as total
        FROM [Data_Transaction] a
        ${filterClause}
        `;

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const sortableColumns: { [key: string]: string } = {
            Transaction_ID: "a.Transaction_ID",
            Entry_Gate_DTM: "a.Entry_Gate_DTM",
            Exit_Gate_DTM: "a.Exit_Gate_DTM",
        };

        const validatedSortBy =
            sortableColumns[sortBy as string] || "a.SQL_DTM";
        const validatedSortOrder =
            (sortOrder as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

        query += ` ORDER BY ${validatedSortBy} ${validatedSortOrder} OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;`;

        request.input("offset", offset);
        request.input("limit", limitNum);

        const [dataResult, countResult] = await Promise.all([
            request.query(query),
            countRequest.query(countQuery),
        ]);

        const total = countResult.recordset[0].total;
        const totalPages = Math.ceil(total / limitNum);

        new ApiResponse(
            200,
            {
                data: dataResult.recordset,
                pagination: {
                    currentPage: pageNum,
                    totalPages,
                    totalItems: total,
                    itemsPerPage: limitNum,
                },
            },
            "Manual open report fetched successfully"
        ).send(res);
    }
);

export {
    getTransactionReport,
    getVehicleInfoReport,
    getGateWiseCollectionReport,
    getGateWiseSummaryReport,
    getComputerStatusReport,
    getGateStatusReport,
    getGateUserReport,
    getComputerUserReport,
    getDashboardStats,
    getManualOpenReport,
};
