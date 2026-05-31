import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { poolPromise } from "../utils/dbConnect";
import ApiErrorResponse from "../utils/ApiErrorResponse";
import asyncHandler from "../utils/asyncHandler";

declare global {
    namespace Express {
        interface Request {
            user?: {
                User_ID: number;
                User_LoginID: string;
                User_Name?: string;
                User_Type?: string;
                Agency_ID?: number;
            };
        }
    }
}

interface DecodedToken {
    User_ID: number;
    User_LoginID: string;
    iat?: number;
    exp?: number;
}

export const authenticate = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    if (!token) {
        new ApiErrorResponse(401, {}, "Access denied. No token provided.", true).send(res);
        return;
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "fallback_secret"
        ) as DecodedToken;

        const pool = await poolPromise;
        const result = await pool
            .request()
            .input("User_ID", decoded.User_ID)
            .query(
                `SELECT SrNo, User_ID, User_LoginID, User_Name, User_Type, Agency_ID, IsActive FROM Master_User WHERE User_ID = @User_ID AND IsActive = 1`
            );

        if (result.recordset.length === 0) {
            new ApiErrorResponse(401, {}, "Session expired or user account is inactive.", true).send(res);
            return;
        }

        const user = result.recordset[0];
        
        req.user = {
            User_ID: user.User_ID,
            User_LoginID: user.User_LoginID,
            User_Name: user.User_Name,
            User_Type: user.User_Type,
            Agency_ID: user.Agency_ID,
        };

        next();
    } catch (error) {
        new ApiErrorResponse(401, {}, "Invalid or expired token.", true).send(res);
    }
});
