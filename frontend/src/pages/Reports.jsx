import React from "react";
import { useLocation } from "react-router";

const Reports = () => {
    const location = useLocation();
    const reportName = location.pathname.split("/").pop()?.replace(/-/g, " ");

    return (
        <div className="">
            <h1 className="text-2xl font-bold capitalize text-primary">
                {reportName === "reports" ? "Reports Dashboard" : reportName}
            </h1>
            <p className="mt-4 text-sidebar-foreground/60">This is the {reportName} report page.</p>
        </div>
    );
};

export default Reports;
