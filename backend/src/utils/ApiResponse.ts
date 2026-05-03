import { Response } from "express";

class ApiResponse {
    message: string;
    data: Object | null;
    statusCode: number;
    success: boolean;
    constructor(statusCode: number, data: Object | null, message: string = "Success") {
        this.message = message;
        this.data = data;
        this.statusCode = statusCode;
        this.success = true;
    }
    send(res: Response) {
        return res.status(this.statusCode).json({
            success: this.success,
            message: this.message,
            data: this.data,
        });
    }
}

export default ApiResponse;
