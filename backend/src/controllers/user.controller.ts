import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { poolPromise } from "../utils/dbConnect";
import ApiResponse from "../utils/ApiResponse";
import ApiErrorResponse from "../utils/ApiErrorResponse";
import asyncHandler from "../utils/asyncHandler";

const getAllusers = asyncHandler(async (req: Request, res: Response) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .query(
            "SELECT SrNo,SQL_MUID,SQL_MDTM,Agency_ID,User_ID,User_Type,User_Name,User_LoginID,User_Password,User_Address,User_Mobile_No,User_ID_Proof_No,User_DoB,User_Joining_Date,IsActive FROM Master_User"
        );
    new ApiResponse(
        200,
        result.recordset,
        "All users fetched successfully"
    ).send(res);
});

const getUserDetails = async (data: any) => {
    const pool = await poolPromise;
    const agency = await pool
        .request()
        .input("Agency_ID", data.Agency_ID)
        .query(
            `SELECT Agency_Name, Agency_ID, Agency_Phone_No, Agency_Website, Working_Mode, License_Validity FROM Master_Agency WHERE Agency_ID = @Agency_ID AND IsActive = 1`
        );
    const vehicles = await pool
        .request()
        .input("Agency_ID", data.Agency_ID)
        .query(
            `SELECT SrNo,Vehicle_ID,Vehicle_Code,Vehicle_Type,Vehicle_Order_Index FROM Master_Vehicle WHERE Agency_ID = @Agency_ID AND IsActive = 1`
        );
    const gates = await pool
        .request()
        .input("Agency_ID", data.Agency_ID)
        .query(
            `SELECT SrNo,Gate_ID,Gate_Code,Gate_Name,Gate_SN,Gate_Direction,IsActive FROM Master_Gate WHERE Agency_ID = @Agency_ID`
        );
    const users = await pool
        .request()
        .input("Agency_ID", data.Agency_ID)
        .query(
            `SELECT SrNo,User_Name,User_ID,User_LoginID FROM Master_User WHERE Agency_ID = @Agency_ID`
        );

    const computers = await pool
        .request()
        .input("Agency_ID", data.Agency_ID)
        .query(
            `SELECT SrNo,Computer_ID,Computer_Code,Computer_SN,IsActive FROM Master_Computer WHERE Agency_ID = @Agency_ID`
        );

    data.agency = agency.recordset[0];
    data.vehicles = vehicles.recordset;
    data.gates = gates.recordset;
    data.users = users.recordset;
    data.computers = computers.recordset;
    delete data.User_Password;
    delete data.User_ID_Proof_No;
    delete data.User_ID_Proof_Image;
    return data;
};

const loginUser = asyncHandler(async (req: Request, res: Response) => {
    const { username, password } = req.body;
    if (!username || !password) {
        new ApiErrorResponse(400, "Username and Password are required").send(
            res
        );
        return;
    }
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("User_LoginID", username)
        .input("User_Password", password)
        .query(
            `SELECT * FROM Master_User WHERE User_LoginID = @User_LoginID AND User_Password = @User_Password AND IsActive = 1`
        );

    if (result.recordset.length === 0) {
        new ApiErrorResponse(401, {}, "Invalid Username or Password").send(res);
        return;
    }
    let data = result.recordset[0];

    data = await getUserDetails(data);

    if (!data.agency) {
        return new ApiErrorResponse(401, {}, "Agency is inactive").send(res);
    }
    if (data.agency?.License_Validity) {
        const expDate: string = new Date(data.agency?.License_Validity)
            .toISOString()
            .split("T")[0]!;
        data.agency.License_Validity = expDate;
        const today = new Date();
        today.setDate(today.getDate() + 1);
        today.setHours(0, 0, 0, 0);
        if (new Date(expDate) < today) {
            return new ApiErrorResponse(401, {}, "License has expired").send(
                res
            );
        }
    }
    const token = jwt.sign(
        { User_ID: data.User_ID, User_LoginID: data.User_LoginID },
        process.env.JWT_SECRET || "fallback_secret",
        { expiresIn: "1h" }
    );
    data.token = token;
    res.status(200).json(
        new ApiResponse(200, data, "User logged in successfully")
    );
});

const verifyUser = asyncHandler(async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    if (!token) {
        new ApiErrorResponse(401, "No token provided").send(res);
        return;
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "fallback_secret"
        ) as any;
        const pool = await poolPromise;
        const result = await pool
            .request()
            .input("User_ID", decoded.User_ID)
            .query(
                `SELECT * FROM Master_User WHERE User_ID = @User_ID AND IsActive = 1`
            );

        if (result.recordset.length === 0) {
            new ApiErrorResponse(401, "User not found or inactive").send(res);
            return;
        }

        let data = result.recordset[0];
        data = await getUserDetails(data);

        new ApiResponse(200, data, "User verified successfully").send(res);
    } catch (error) {
        new ApiErrorResponse(401, "Invalid or expired token").send(res);
    }
});

const logoutUser = asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json(
        new ApiResponse(200, {}, "User logged out successfully")
    );
});

export { loginUser, getAllusers, logoutUser, verifyUser };
