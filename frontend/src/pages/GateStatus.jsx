import { useState, useEffect, useCallback, useContext } from "react";
import PaginationTable from "../components/PaginationTable";
import apiService from "../utils/apiService";
import { Context } from "../utils/Context";
import toaster from "../utils/toaster";
import { formatTimestamp } from "../utils/helperFunctions";
import { Spinner } from "../components/ui/spinner";

const GateStatus = () => {
    const { user, rowsPerPageMap, setRowsPerPage } = useContext(Context);
    const rowsPerPage = rowsPerPageMap["GateStatus"] || 10;
    const [currentPage, setCurrentPage] = useState(1);
    const [data, setData] = useState([]);
    const [tableData, setTableData] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState({
        table: false,
        print: false,
        excel: false,
    });
    const [sortConfig, setSortConfig] = useState({
        key: "Status_DTM",
        direction: "desc",
    });

    const fetchGateStatus = useCallback(async () => {
        setLoading((prev) => ({ ...prev, table: true }));
        try {
            const params = {
                page: currentPage,
                limit: rowsPerPage,
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
            };

            const response = await apiService.get("/reports/gate-status", {
                params,
            });
            if (response?.success) {
                setData(response.data.data);
                setTotalPages(response.data.pagination.totalPages);
            }
        } catch (error) {
            console.error("Error fetching gate status:", error);
            toaster("error", "Failed to fetch gate status");
        } finally {
            setLoading((prev) => ({ ...prev, table: false }));
        }
    }, [currentPage, user?.Agency_ID, rowsPerPage, sortConfig]);

    useEffect(() => {
        fetchGateStatus();
    }, [fetchGateStatus]);

    const columns = [
        { key: "SrNo", header: "SR.", isShortable: false },
        { key: "Status_DTM", header: "STATUS DATE/TIME", isShortable: true },
        { key: "User_Name", header: "USER / OPERATOR", isShortable: true },
        { key: "Gate_Code", header: "CODE", isShortable: true },
        { key: "Gate_Name", header: "GATE NAME", isShortable: true },
        { key: "Gate_Direction", header: "DIRECTION", isShortable: true },
        { key: "Gate_SN", header: "GATE S/N", isShortable: true },
        { key: "Gate_App_Version", header: "APP. VERSION", isShortable: true },
        { key: "Status", header: "STATUS", isShortable: true },
    ];

    useEffect(() => {
        const t = data.map((d, i) => {
            return {
                ...d,
                SrNo: rowsPerPage * (currentPage - 1) + (i + 1),
                Status_DTM: d.Status_DTM ? formatTimestamp(d.Status_DTM) : "--",
                Status: d.Gate_IsActive ? (
                    <p className="text-green-600 font-semibold">ACTIVE</p>
                ) : (
                    <p className="text-red-600 font-semibold">INACTIVE</p>
                ),
            };
        });
        setTableData(t);
    }, [data, rowsPerPage, currentPage]);

    const handleSort = (columnKey, order) => {
        setSortConfig({ key: columnKey, direction: order });
        setCurrentPage(1);
    };

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const handlePrint = async (visibleColumns) => {
        setLoading((prev) => ({ ...prev, print: true }));
        try {
            const params = {
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile(
                "/pdf/gate-status",
                "Gate_Status_Report.pdf",
                { params }
            );
            toaster("success", "PDF report downloaded successfully");
        } catch (error) {
            console.error("Error downloading PDF:", error);
            toaster("error", "Failed to download PDF report");
        } finally {
            setLoading((prev) => ({ ...prev, print: false }));
        }
    };

    const handleExcel = async (visibleColumns) => {
        setLoading((prev) => ({ ...prev, excel: true }));
        try {
            const params = {
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile(
                "/excel/gate-status",
                "Gate_Status_Report.xlsx",
                { params }
            );
            toaster("success", "Excel report downloaded successfully");
        } catch (error) {
            console.error("Error downloading Excel:", error);
            toaster("error", "Failed to download Excel report");
        } finally {
            setLoading((prev) => ({ ...prev, excel: false }));
        }
    };

    return (
        <div className="p-1 flex flex-col">
            <div className="flex items-center w-full h-full justify-center gap-4 mt-4 mb-1 ms-2">
                {loading.table && <Spinner className="size-6" />}
            </div>

            {!loading.table && (
                <PaginationTable
                    position="top"
                    columns={columns}
                    data={tableData}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onSort={handleSort}
                    onPageChange={handlePageChange}
                    onPrintClick={handlePrint}
                    isPrintLoading={loading.print}
                    onExcelClick={handleExcel}
                    isExcelLoading={loading.excel}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(val) => {
                        setRowsPerPage("GateStatus", val);
                        setCurrentPage(1);
                    }}
                />
            )}
        </div>
    );
};

export default GateStatus;
