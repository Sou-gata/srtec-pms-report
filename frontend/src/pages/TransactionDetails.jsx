import { useState, useEffect, useCallback, useContext } from "react";
import TransactionFilter from "../components/TransactionFilter";
import PaginationTable from "../components/PaginationTable";
import apiService from "../utils/apiService";
import { Context } from "../utils/Context";
import toaster from "../utils/toaster";
import { formatTimestamp } from "../utils/helperFunctions";
import { Spinner } from "../components/ui/spinner";

const TransactionDetails = () => {
    const { user, rowsPerPageMap, setRowsPerPage } = useContext(Context);
    const rowsPerPage = rowsPerPageMap["TransactionDetails"] || 10;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const initialFilters = {
        entryGate: "",
        exitGate: "",
        vehicleType: "",
        operator: "",
        vehicleNo: "",
        ticketNo: "",
        paymentType: "",
        entryChecked: true,
        exitChecked: true,
        entryFromDate: today,
        entryToDate: new Date(),
        exitFromDate: today,
        exitToDate: new Date(),
    };

    const [filters, setFilters] = useState(initialFilters);
    const [currentPage, setCurrentPage] = useState(1);
    const [data, setData] = useState([]);
    const [tableData, setTableData] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [totalAmount, setTotalAmount] = useState(0);
    const [loading, setLoading] = useState({ table: false, print: false, excel: false });
    const [sortConfig, setSortConfig] = useState({ key: "Entry_Gate_DTM", direction: "desc" });

    const handleReset = () => {
        setFilters(initialFilters);
        setCurrentPage(1);
    };

    const fetchTransactions = useCallback(async () => {
        setLoading((prev) => ({ ...prev, table: true }));
        try {
            const params = {
                ...filters,
                page: currentPage,
                limit: rowsPerPage,
                agencyId: user?.Agency_ID || 1,
                entryChecked: filters.paymentType === "manual open" ? true : filters.entryChecked,
                exitChecked: filters.paymentType === "manual open" ? false : filters.exitChecked,
                entryFromDate: filters.entryFromDate?.toISOString(),
                entryToDate: filters.entryToDate?.toISOString(),
                exitFromDate: filters.exitFromDate?.toISOString(),
                exitToDate: filters.exitToDate?.toISOString(),
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
            };

            const response = await apiService.get("/reports/transactions", { params });
            if (response?.success) {
                setData(response.data.data);
                setTotalPages(response.data.pagination.totalPages);
                setTotalAmount(response.data.totalAmount || 0);
            }
        } catch (error) {
            console.error("Error fetching transactions:", error);
            toaster("error", "Failed to fetch transaction details");
        } finally {
            setLoading((prev) => ({ ...prev, table: false }));
        }
    }, [filters, currentPage, user?.Agency_ID, sortConfig, rowsPerPage]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    const columns = [
        { key: "SrNo", header: "SR.", isShortable: false },
        { key: "Transaction_ID", header: "TICKIT NO.", isShortable: false },
        { key: "Transaction_Type", header: "TRANS. TYPE", isShortable: false },
        { key: "Vehicle_TYPE", header: "VEHICLE TYPE", isShortable: true },
        { key: "Vehicle_No", header: "VEHICLE NO", isShortable: false },
        {
            key: "Entry_Gate_DTM",
            header: (
                <p>
                    ENTRY
                    <br />
                    DATE/TIME
                </p>
            ),
            isShortable: true,
        },
        { key: "Entry_Gate_Name", header: "ENTRY GATE", isShortable: false },
        {
            key: "Exit_Gate_DTM",
            header: (
                <p>
                    EXIT
                    <br />
                    DATE/TIME
                </p>
            ),
            isShortable: true,
        },
        { key: "Exit_Gate_Name", header: "EXIT GATE", isShortable: false },
        {
            key: "Parking_Time",
            header: (
                <p>
                    PARKING
                    <br />
                    TIME
                </p>
            ),
            isShortable: true,
        },
        {
            key: "Parking_Amount",
            header: (
                <p>
                    PARKING
                    <br />
                    AMOUNT
                </p>
            ),
            isShortable: false,
        },
        {
            key: "Night_Amount",
            header: (
                <p>
                    NIGHT
                    <br />
                    AMOUNT
                </p>
            ),
            isShortable: true,
        },
        {
            key: "C_GST_Amount",
            header: (
                <p>
                    TAX
                    <br />
                    AMOUNT
                </p>
            ),
            isShortable: false,
        },
        {
            key: "Total_Amount",
            header: (
                <p>
                    TOTAL
                    <br />
                    AMOUNT
                </p>
            ),
            isShortable: true,
        },
    ];

    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
        setCurrentPage(1);
    };

    const handleApplyFilter = () => {
        setCurrentPage(1);
        fetchTransactions();
    };

    useEffect(() => {
        const t = data.map((d, i) => {
            return {
                ...d,
                SrNo: rowsPerPage * (currentPage - 1) + (i + 1),
                Entry_Gate_DTM: formatTimestamp(d.Entry_Gate_DTM),
                Exit_Gate_DTM: d.Exit_Gate_DTM ? formatTimestamp(d.Exit_Gate_DTM) : "--",
                Transaction_Type: d.Transaction_Type ? d.Transaction_Type.toUpperCase() : "--",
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
                ...filters,
                agencyId: user?.Agency_ID || 1,
                entryChecked: filters.paymentType === "manual open" ? true : filters.entryChecked,
                exitChecked: filters.paymentType === "manual open" ? false : filters.exitChecked,
                entryFromDate: filters.entryFromDate?.toISOString(),
                entryToDate: filters.entryToDate?.toISOString(),
                exitFromDate: filters.exitFromDate?.toISOString(),
                exitToDate: filters.exitToDate?.toISOString(),
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile("/pdf/transactions", "Transaction_Report.pdf", { params });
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
                ...filters,
                agencyId: user?.Agency_ID || 1,
                entryChecked: filters.paymentType === "manual open" ? true : filters.entryChecked,
                exitChecked: filters.paymentType === "manual open" ? false : filters.exitChecked,
                entryFromDate: filters.entryFromDate?.toISOString(),
                entryToDate: filters.entryToDate?.toISOString(),
                exitFromDate: filters.exitFromDate?.toISOString(),
                exitToDate: filters.exitToDate?.toISOString(),
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile("/excel/transactions", "Transaction_Report.xlsx", { params });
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
            />

            <div className="flex items-center w-full h-full justify-center gap-4 mt-4 mb-1 ms-2">
                {loading.table && <Spinner className="size-6" />}
            </div>

            {!loading.table && (
                <PaginationTable
                    title={
                        <p className="text-end">
                            Total Amount: ₹
                            {totalAmount.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </p>
                    }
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
                        setRowsPerPage("TransactionDetails", val);
                        setCurrentPage(1);
                    }}
                />
            )}
        </div>
    );
};

export default TransactionDetails;
