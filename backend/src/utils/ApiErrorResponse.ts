import { Response } from "express";
import ApiResponse from "./ApiResponse";

class ApiErrorResponse extends ApiResponse {
    success: boolean;
    sessionExpired: boolean;
    constructor(
        statusCode: number,
        data: Object | null = {},
        message: string = "Something went wrong",
        sessionExpired: boolean = false
    ) {
        super(statusCode, data, message);
        this.success = false;
        this.sessionExpired = sessionExpired;
    }
    send(res: Response) {
        return res.status(this.statusCode).json({
            success: this.success,
            message: this.message,
            data: this.data,
            ...(this.sessionExpired !== undefined && { 
                sessionExpired: this.sessionExpired,
                seassonExpired: this.sessionExpired
            }),
        });
    }
}
export default ApiErrorResponse;
