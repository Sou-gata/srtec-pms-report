import { useState, useEffect, useCallback, useContext } from "react";
import TransactionFilter from "../components/TransactionFilter";
import PaginationTable from "../components/PaginationTable";
import apiService from "../utils/apiService";
import { Context } from "../utils/Context";
import toaster from "../utils/toaster";
import { formatTimestamp } from "../utils/helperFunctions";
import { Spinner } from "../components/ui/spinner";

const ManualOpens = () => {
    const { user, rowsPerPageMap, setRowsPerPage } = useContext(Context);
    const rowsPerPage = rowsPerPageMap["ManualOpens"] || 10;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const initialFilters = {
        entryGate: "",
        exitGate: "",
        entryChecked: false,
        exitChecked: false,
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
    const [loading, setLoading] = useState({
        table: false,
        print: false,
        excel: false,
    });
    const [sortConfig, setSortConfig] = useState({
        key: "Entry_Gate_DTM",
        direction: "desc",
    });

    const handleReset = () => {
        setFilters(initialFilters);
        setCurrentPage(1);
    };

    const fetchTransactions = useCallback(async () => {
        setLoading((prev) => ({ ...prev, table: true }));
        try {
            const params = {
                entryGate: filters.entryGate,
                exitGate: filters.exitGate,
                entryChecked: filters.entryChecked,
                exitChecked: filters.exitChecked,
                entryFromDate: filters.entryFromDate?.toISOString(),
                entryToDate: filters.entryToDate?.toISOString(),
                exitFromDate: filters.exitFromDate?.toISOString(),
                exitToDate: filters.exitToDate?.toISOString(),
                page: currentPage,
                limit: rowsPerPage,
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
            };

            const response = await apiService.get("/reports/manual-opens", {
                params,
            });
            if (response?.success) {
                setData(response.data.data);
                setTotalPages(response.data.pagination.totalPages);
            }
        } catch (error) {
            console.error("Error fetching manual opens:", error);
            toaster("error", "Failed to fetch manual open report");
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
        {
            key: "Entry_Gate_DTM",
            header: "ENTRY DATE TIME",
            isShortable: true,
        },
        { key: "Entry_Gate_Name", header: "ENTRY GATE", isShortable: false },
        { key: "Entry_User", header: "ENTRY USER", isShortable: false },
        {
            key: "Exit_Gate_DTM",
            header: "EXIT DATE TIME",
            isShortable: true,
        },
        { key: "Exit_Gate_Name", header: "EXIT GATE", isShortable: false },
        { key: "Exit_User", header: "EXIT USER", isShortable: false },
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
            const hasEntry = !!d.Entry_Gate_DTM;
            const hasExit = !!d.Exit_Gate_DTM;
            const showEntry = !(hasEntry && hasExit);

            return {
                ...d,
                SrNo: rowsPerPage * (currentPage - 1) + (i + 1),
                Entry_Gate_DTM:
                    showEntry && d.Entry_Gate_DTM
                        ? formatTimestamp(d.Entry_Gate_DTM)
                        : "--",
                Entry_Gate_Name:
                    showEntry && d.Entry_Gate_Name ? d.Entry_Gate_Name : "--",
                Entry_User: showEntry && d.Entry_User ? d.Entry_User : "--",
                Exit_Gate_DTM: d.Exit_Gate_DTM
                    ? formatTimestamp(d.Exit_Gate_DTM)
                    : "--",
                Exit_Gate_Name: d.Exit_Gate_Name || "--",
                Exit_User: d.Exit_User || "--",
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
                entryGate: filters.entryGate,
                exitGate: filters.exitGate,
                entryChecked: filters.entryChecked,
                exitChecked: filters.exitChecked,
                entryFromDate: filters.entryFromDate?.toISOString(),
                entryToDate: filters.entryToDate?.toISOString(),
                exitFromDate: filters.exitFromDate?.toISOString(),
                exitToDate: filters.exitToDate?.toISOString(),
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile(
                "/pdf/manual-opens",
                "Manual_Open_Report.pdf",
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
                entryGate: filters.entryGate,
                exitGate: filters.exitGate,
                entryChecked: filters.entryChecked,
                exitChecked: filters.exitChecked,
                entryFromDate: filters.entryFromDate?.toISOString(),
                entryToDate: filters.entryToDate?.toISOString(),
                exitFromDate: filters.exitFromDate?.toISOString(),
                exitToDate: filters.exitToDate?.toISOString(),
                agencyId: user?.Agency_ID || 1,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
                visibleColumns: visibleColumns.join(","),
            };

            await apiService.downloadFile(
                "/excel/manual-opens",
                "Manual_Open_Report.xlsx",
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
                showEntryGate={true}
                showExitGate={true}
                showGate={false}
                showComputer={false}
                showVehicleType={false}
                showVehicleNo={false}
                showTicketNo={false}
                showPaymentType={false}
                showTransactionTypeCheckboxes={true}
                showEntryCheckbox={true}
                showExitCheckbox={true}
                showOperator={false}
                isManualOpenPage={true}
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
                        setRowsPerPage("ManualOpens", val);
                        setCurrentPage(1);
                    }}
                />
            )}
        </div>
    );
};

export default ManualOpens;
