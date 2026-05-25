import { useState, useEffect, useCallback, useContext } from "react";
import TransactionFilter from "../components/TransactionFilter";
import apiService from "../utils/apiService";
import { Context } from "../utils/Context";
import toaster from "../utils/toaster";
import { formatTimestamp } from "../utils/helperFunctions";
import { Spinner } from "../components/ui/spinner";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { Button } from "../components/ui/button";
import DownloadDialog from "../components/DownloadDialog";

const GateWiseCollection = () => {
    const { user } = useContext(Context);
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
    const [data, setData] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState({ table: false, print: false, excel: false });
    const [isDownloadDialogOpen, setIsDownloadDialogOpen] = useState(false);

    const handleReset = () => {
        setFilters(initialFilters);
    };

    const fetchReport = useCallback(async () => {
        setLoading((prev) => ({ ...prev, table: true }));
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
                page: currentPage,
                limit: 5,
            };

            const response = await apiService.get("/reports/gate-wise-collection", { params });
            if (response?.success) {
                setData(response.data.data);
                setTotalPages(response.data.pagination.totalPages);
            }
        } catch (error) {
            console.error("Error fetching report:", error);
            toaster("error", "Failed to fetch gate wise collection report");
        } finally {
            setLoading((prev) => ({ ...prev, table: false }));
        }
    }, [filters, user?.Agency_ID, currentPage]);

    const handlePrint = async () => {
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
            };

            await apiService.downloadFile(
                "/pdf/gate-wise-collection",
                "GateWiseCollectionReport.pdf",
                { params }
            );
            toaster("success", "PDF report downloaded successfully");
        } catch (error) {
            console.error("Error generating PDF:", error);
            toaster("error", "Failed to generate PDF report");
        } finally {
            setLoading((prev) => ({ ...prev, print: false }));
        }
    };

    const handleExcel = async () => {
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
            };

            await apiService.downloadFile(
                "/excel/gate-wise-collection",
                "GateWiseCollectionReport.xlsx",
                { params }
            );
            toaster("success", "Excel report downloaded successfully");
        } catch (error) {
            console.error("Error generating Excel:", error);
            toaster("error", "Failed to generate Excel report");
        } finally {
            setLoading((prev) => ({ ...prev, excel: false }));
        }
    };

    useEffect(() => {
        fetchReport();
    }, [fetchReport, currentPage]);

    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
        setCurrentPage(1);
    };

    const handleApplyFilter = () => {
        setCurrentPage(1);
        fetchReport();
    };

    // Grouping logic for the table
    const renderTableBody = () => {
        if (data.length === 0) {
            return (
                <tr>
                    <td colSpan="15" className="text-center py-8 text-muted-foreground italic">
                        No data available
                    </td>
                </tr>
            );
        }

        // 1. Generate all rows (data + subtotals)
        const allRows = [];
        let currentDate = null;
        let currentGate = null;
        let currentOperator = null;

        let dateTotal = 0;
        let gateTotal = 0;
        let operatorTotal = 0;

        data.forEach((item, index) => {
            const itemDate = format(new Date(item.Exit_Gate_DTM), "dd MMM yyyy");
            const itemGate = item.Exit_Gate_Name || "--";
            const itemOperator = item.Operator_Name || "--";

            // When group changes, push subtotals
            if (currentDate !== null && currentDate !== itemDate) {
                allRows.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });
                allRows.push({
                    type: "total-gate",
                    gateName: currentGate,
                    total: gateTotal,
                    date: currentDate,
                });
                allRows.push({ type: "total-date", dateStr: currentDate, total: dateTotal });

                operatorTotal = 0;
                gateTotal = 0;
                dateTotal = 0;
            } else if (currentGate !== null && currentGate !== itemGate) {
                allRows.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });
                allRows.push({
                    type: "total-gate",
                    gateName: currentGate,
                    total: gateTotal,
                    date: currentDate,
                });

                operatorTotal = 0;
                gateTotal = 0;
            } else if (currentOperator !== null && currentOperator !== itemOperator) {
                allRows.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });

                operatorTotal = 0;
            }

            currentDate = itemDate;
            currentGate = itemGate;
            currentOperator = itemOperator;

            dateTotal += item.Total_Amount;
            gateTotal += item.Total_Amount;
            operatorTotal += item.Total_Amount;

            allRows.push({ type: "data", ...item, itemDate, itemGate, itemOperator });

            if (index === data.length - 1) {
                allRows.push({
                    type: "total-op",
                    opName: currentOperator,
                    total: operatorTotal,
                    date: currentDate,
                    gate: currentGate,
                });
                allRows.push({
                    type: "total-gate",
                    gateName: currentGate,
                    total: gateTotal,
                    date: currentDate,
                });
                allRows.push({ type: "total-date", dateStr: currentDate, total: dateTotal });
            }
        });

        for (let i = 0; i < allRows.length; i++) {
            const row = allRows[i];

            if (row.type === "data") {
                if (
                    i === 0 ||
                    allRows[i - 1].itemDate !== row.itemDate ||
                    allRows[i - 1].type === "total-date"
                ) {
                    let span = 0;
                    for (let j = i; j < allRows.length; j++) {
                        if (
                            allRows[j].itemDate === row.itemDate ||
                            allRows[j].date === row.itemDate
                        ) {
                            if (allRows[j].type !== "total-date") span++;
                            else break;
                        } else break;
                    }
                    row.dateSpan = span;
                }

                if (
                    i === 0 ||
                    allRows[i - 1].itemGate !== row.itemGate ||
                    allRows[i - 1].itemDate !== row.itemDate ||
                    allRows[i - 1].type === "total-gate"
                ) {
                    let span = 0;
                    for (let j = i; j < allRows.length; j++) {
                        if (
                            (allRows[j].itemGate === row.itemGate ||
                                allRows[j].gate === row.itemGate) &&
                            (allRows[j].itemDate === row.itemDate ||
                                allRows[j].date === row.itemDate)
                        ) {
                            if (
                                allRows[j].type !== "total-gate" &&
                                allRows[j].type !== "total-date"
                            )
                                span++;
                            else break;
                        } else break;
                    }
                    row.gateSpan = span;
                }

                // Calculate Operator Span (Includes only data, NOT op-total)
                if (
                    i === 0 ||
                    allRows[i - 1].itemOperator !== row.itemOperator ||
                    allRows[i - 1].itemGate !== row.itemGate ||
                    allRows[i - 1].itemDate !== row.itemDate ||
                    allRows[i - 1].type === "total-op"
                ) {
                    let span = 0;
                    for (let j = i; j < allRows.length; j++) {
                        if (
                            (allRows[j].itemOperator === row.itemOperator ||
                                allRows[j].opName === row.itemOperator) &&
                            (allRows[j].itemGate === row.itemGate ||
                                allRows[j].gate === row.itemGate) &&
                            (allRows[j].itemDate === row.itemDate ||
                                allRows[j].date === row.itemDate)
                        ) {
                            if (allRows[j].type === "data") span++;
                            else break;
                        } else break;
                    }
                    row.opSpan = span;
                }
            }
        }

        // 3. Render
        let dateSpanLeft = 0;
        let gateSpanLeft = 0;
        let opSpanLeft = 0;

        return allRows.map((row, index) => {
            const cells = [];

            // Handle Date Column
            if (dateSpanLeft === 0) {
                if (row.dateSpan) {
                    cells.push(
                        <td
                            key="date"
                            rowSpan={row.dateSpan}
                            className="border-r border-b px-1 py-1 text-[10px] text-center bg-card align-middle"
                        >
                            {row.itemDate}
                        </td>
                    );
                    dateSpanLeft = row.dateSpan;
                }
            }
            if (dateSpanLeft > 0) dateSpanLeft--;

            // Handle Gate Column
            if (gateSpanLeft === 0) {
                if (row.gateSpan) {
                    cells.push(
                        <td
                            key="gate"
                            rowSpan={row.gateSpan}
                            className="border-r border-b px-1 py-1 text-[10px] text-center bg-card align-middle"
                        >
                            {row.itemGate}
                        </td>
                    );
                    gateSpanLeft = row.gateSpan;
                }
            }
            if (gateSpanLeft > 0) gateSpanLeft--;

            // Handle Operator Column
            if (opSpanLeft === 0) {
                if (row.opSpan) {
                    cells.push(
                        <td
                            key="op"
                            rowSpan={row.opSpan}
                            className="border-r border-b px-1 py-1 text-[10px] text-center bg-card align-middle"
                        >
                            {row.itemOperator}
                        </td>
                    );
                    opSpanLeft = row.opSpan;
                }
            }
            if (opSpanLeft > 0) opSpanLeft--;

            if (row.type === "data") {
                return (
                    <tr
                        key={`row-${index}`}
                        className="hover:bg-accent/30 transition-colors border-b"
                    >
                        {cells}
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Transaction_ID}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Transaction_Type ? row.Transaction_Type.toUpperCase() : "--"}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {format(new Date(row.Exit_Gate_DTM), "HH:mm:ss")}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Vehicle_TYPE}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Vehicle_No}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {formatTimestamp(row.Entry_Gate_DTM)}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Entry_Gate_Name}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Parking_Time}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Parking_Amount.toFixed(2)}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Night_Amount.toFixed(2)}
                        </td>
                        <td className="border-r px-1 py-1 text-[10px] text-center">
                            {row.Tax_Amount.toFixed(2)}
                        </td>
                        <td className="px-1 py-1 text-[10px] text-center">
                            {row.Total_Amount.toFixed(2)}
                        </td>
                    </tr>
                );
            } else if (row.type === "total-op") {
                // Operator total row: Date and Gate are spanned.
                return (
                    <tr key={`row-${index}`} className="bg-muted/10 font-bold border-b">
                        {cells}
                        <td colSpan="10" className="border-r"></td>
                        <td colSpan="2" className="text-right border-r px-2 py-1 text-[10px]">
                            [ {row.opName} ] :
                        </td>
                        <td className="text-center px-2 py-1 text-[10px] bg-muted/20">
                            {row.total.toFixed(2)}
                        </td>
                    </tr>
                );
            } else if (row.type === "total-gate") {
                // Gate total row: Date is spanned.
                return (
                    <tr key={`row-${index}`} className="bg-muted/30 font-bold border-b">
                        {cells}
                        <td colSpan="11" className="border-r"></td>
                        <td colSpan="2" className="text-right border-r px-2 py-1 text-[10px]">
                            [ {row.gateName} ] :
                        </td>
                        <td className="text-center px-2 py-1 text-[10px] bg-muted/40">
                            {row.total.toFixed(2)}
                        </td>
                    </tr>
                );
            } else if (row.type === "total-date") {
                // Date total row: Nothing spanned.
                return (
                    <tr key={`row-${index}`} className="bg-muted/50 font-bold border-b">
                        <td colSpan="2" className="border-r px-2 py-1 text-[10px] bg-muted/10"></td>
                        <td className="border-r px-2 py-1 text-[10px] uppercase text-center">
                            TOTAL
                        </td>
                        <td colSpan="8" className="border-r"></td>
                        <td colSpan="3" className="text-right border-r px-2 py-1 text-[10px]">
                            [ {row.dateStr} ] :
                        </td>
                        <td className="text-center px-2 py-1 text-[10px] bg-muted/60">
                            {row.total.toFixed(2)}
                        </td>
                    </tr>
                );
            }
            return null;
        });
    };

    return (
        <div className="p-1 flex flex-col h-full overflow-hidden">
            <TransactionFilter
                value={filters}
                onChange={handleFilterChange}
                onClickFilter={handleApplyFilter}
                onReset={handleReset}
                showEntryGate={false}
            />

            <div className="flex items-center w-full justify-center gap-4 mt-2">
                {loading.table && <Spinner className="size-6" />}
            </div>

            {!loading.table && (
                <>
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center px-2 py-3 border rounded-lg bg-card mb-2 shadow-sm">
                        <div className="text-xs text-muted-foreground">
                            Page <span className="font-medium text-foreground">{currentPage}</span>{" "}
                            of <span className="font-medium text-foreground">{totalPages}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(1)}
                                disabled={currentPage <= 1}
                                className="h-8 w-8 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50"
                            >
                                «
                            </button>
                            <button
                                onClick={() => setCurrentPage(currentPage - 1)}
                                disabled={currentPage <= 1}
                                className="h-8 w-8 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50"
                            >
                                ‹
                            </button>
                            <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }, (_, i) => i + 1)
                                    .filter(
                                        (p) =>
                                            p === 1 ||
                                            p === totalPages ||
                                            Math.abs(p - currentPage) <= 1
                                    )
                                    .map((p, i, arr) => (
                                        <div key={p} className="flex items-center gap-1">
                                            {i > 0 && arr[i - 1] !== p - 1 && (
                                                <span className="text-xs">...</span>
                                            )}
                                            <button
                                                onClick={() => setCurrentPage(p)}
                                                className={`h-8 w-8 text-xs flex items-center justify-center rounded border ${
                                                    currentPage === p
                                                        ? "bg-primary text-primary-foreground border-primary"
                                                        : "bg-background hover:bg-accent"
                                                }`}
                                            >
                                                {p}
                                            </button>
                                        </div>
                                    ))}
                            </div>
                            <button
                                onClick={() => setCurrentPage(currentPage + 1)}
                                disabled={currentPage >= totalPages}
                                className="h-8 w-8 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50"
                            >
                                ›
                            </button>
                            <button
                                onClick={() => setCurrentPage(totalPages)}
                                disabled={currentPage >= totalPages}
                                className="h-8 w-8 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50"
                            >
                                »
                            </button>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Download"
                            onClick={() => setIsDownloadDialogOpen(true)}
                            disabled={loading.print || loading.excel}
                        >
                            {loading.print || loading.excel ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            ) : (
                                <Download className="h-4 w-4" />
                            )}
                            <span className="sr-only">Download</span>
                        </Button>
                    </div>
                    <div className="flex-1 overflow-auto border rounded-lg bg-card shadow-sm">
                        <table className="min-w-full text-sm text-left border-collapse">
                            <thead className="bg-muted/50 text-muted-foreground font-bold border-b sticky top-0 z-10">
                                <tr>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Date
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Exit Gate
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Operator
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Ticket No.
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Trans. Type
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Time
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Vehicle Type
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Vehicle No.
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Entry Date / Time
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Entry Gate
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Parking Time (Min.)
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Parking Amount
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Night Amount
                                    </th>
                                    <th className="border-r px-1 py-2 text-center text-[10px] uppercase">
                                        Tax Amount
                                    </th>
                                    <th className="px-1 py-2 text-center text-[10px] uppercase">
                                        Total Amount
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-card">{renderTableBody()}</tbody>
                        </table>
                    </div>
                </>
            )}

            <DownloadDialog
                isOpen={isDownloadDialogOpen}
                onClose={() => setIsDownloadDialogOpen(false)}
                onDownloadPdf={() => {
                    setIsDownloadDialogOpen(false);
                    handlePrint();
                }}
                onDownloadExcel={() => {
                    setIsDownloadDialogOpen(false);
                    handleExcel();
                }}
                isPdfLoading={loading.print}
                isExcelLoading={loading.excel}
            />
        </div>
    );
};

export default GateWiseCollection;
