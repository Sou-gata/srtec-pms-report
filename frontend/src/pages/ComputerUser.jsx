import { useState, useEffect, useCallback, useContext } from "react";
import TransactionFilter from "../components/TransactionFilter";
import PaginationTable from "../components/PaginationTable";
import apiService from "../utils/apiService";
import { Context } from "../utils/Context";
import toaster from "../utils/toaster";
import { formatTimestamp } from "../utils/helperFunctions";
import { Spinner } from "../components/ui/spinner";

const ComputerUser = () => {
    const { user, rowsPerPageMap, setRowsPerPage } = useContext(Context);
    const rowsPerPage = rowsPerPageMap["ComputerUser"] || 10;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const initialFilters = {
        computer: "",
        operator: "",
        entryChecked: true,
        exitChecked: false,
        entryFromDate: today,
        entryToDate: new Date(),
    };

    const [filters, setFilters] = useState(initialFilters);
    const [currentPage, setCurrentPage] = useState(1);
    const [data, setData] = useState([]);
    const [tableData, setTableData] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState({ table: false, print: false, excel: false });
    const [sortConfig, setSortConfig] = useState({
        key: "LogIn_DTM",
        direction: "desc",
    });

    const handleReset = () => {
        setFilters(initialFilters);
        setCurrentPage(1);
    };

    const fetchComputerUsers = useCallback(async () => {
        setLoading((prev) => ({ ...prev, table: true }));
        try {
            const params = {
                ...filters,
                page: currentPage,
                limit: rowsPerPage,
                agencyId: user?.Agency_ID || 1,
                fromDate: filters.entryFromDate?.toISOString(),
                toDate: filters.entryToDate?.toISOString(),
                computer: filters.computer,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
            };

            const response = await apiService.get("/reports/computer-user", {
                params,
            });
            if (response?.success) {
                setData(response.data.data);
                setTotalPages(response.data.pagination.totalPages);
            }
        } catch (error) {
            console.error("Error fetching computer users:", error);
            toaster("error", "Failed to fetch computer user details");
        } finally {
            setLoading((prev) => ({ ...prev, table: false }));
        }
    }, [filters, currentPage, user?.Agency_ID, sortConfig, rowsPerPage]);

    useEffect(() => {
        fetchComputerUsers();
    }, [fetchComputerUsers]);

    const columns = [
        { key: "SrNo", header: "SR.", isShortable: false },
        {
            key: "LogIn_DTM",
            header: "LOGIN DATE/TIME",
            isShortable: true,
        },
        {
            key: "LogOut_DTM",
            header: "LOGOUT DATE/TIME",
            isShortable: true,
        },
        {
            key: "Session_Duration",
            header: "SESSION DURATION",
            isShortable: false,
        },
        { key: "User_Name", header: "USER / OPERATOR", isShortable: true },
        { key: "Computer_Code", header: "CODE", isShortable: true },
        { key: "Computer_SN", header: "COMPUTER S/N", isShortable: true },
        {
            key: "Computer_App_Version",
            header: "APP. VERSION",
            isShortable: true,
        },
    ];

    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
        setCurrentPage(1);
    };

    const handleApplyFilter = () => {
        setCurrentPage(1);
        fetchComputerUsers();
    };

    useEffect(() => {
        const t = data.map((d, i) => {
            return {
                ...d,
                SrNo: rowsPerPage * (currentPage - 1) + (i + 1),
                LogIn_DTM: d.LogIn_DTM ? formatTimestamp(d.LogIn_DTM) : "--",
                LogOut_DTM: d.LogOut_DTM ? formatTimestamp(d.LogOut_DTM) : "--",
                Session_Duration: d.Session_Duration || "00:00:00",
                Computer_App_Version: (
                    <div className="w-full h-full text-center font-semibold">
                        {d.Computer_App_Version || "--"}
                    </div>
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
                fromDate: filters.entryFromDate?.toISOString(),
                toDate: filters.entryToDate?.toISOString(),
                computer: filters.computer,
                operator: filters.operator,
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile(
                "/pdf/computer-user",
                "Computer_User_Report.pdf",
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
                fromDate: filters.entryFromDate?.toISOString(),
                toDate: filters.entryToDate?.toISOString(),
                computer: filters.computer,
                operator: filters.operator,
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile(
                "/excel/computer-user",
                "Computer_User_Report.xlsx",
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
            <TransactionFilter
                value={filters}
                onChange={handleFilterChange}
                onClickFilter={handleApplyFilter}
                onReset={handleReset}
                showExitGate={false}
                showEntryGate={false}
                showGate={false}
                showComputer={true}
                showVehicleType={false}
                showVehicleNo={false}
                showTicketNo={false}
                showPaymentType={false}
                showTransactionTypeCheckboxes={false}
            />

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
                        setRowsPerPage("ComputerUser", val);
                        setCurrentPage(1);
                    }}
                />
            )}
        </div>
    );
};

export default ComputerUser;
