import { useState, useEffect, useCallback, useContext } from "react";
import TransactionFilter from "../components/TransactionFilter";
import apiService from "../utils/apiService";
import { Context } from "../utils/Context";
import toaster from "../utils/toaster";
import { Spinner } from "../components/ui/spinner";
import { format } from "date-fns";
import { Printer } from "lucide-react";
import { Button } from "../components/ui/button";

const GateWiseSummary = () => {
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
    const [loading, setLoading] = useState({ table: false, print: false });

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

            const response = await apiService.get("/reports/gate-wise-summary", { params });
            if (response?.success) {
                setData(response.data.data);
                setTotalPages(response.data.pagination.totalPages);
            }
        } catch (error) {
            console.error("Error fetching report:", error);
            toaster("error", "Failed to fetch gate wise summary report");
        } finally {
            setLoading((prev) => ({ ...prev, table: false }));
        }
    }, [filters, user?.Agency_ID, currentPage]);

    const handlePrint = () => {
        console.log("printing");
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
                    <td colSpan="12" className="text-center py-8 text-muted-foreground italic">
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
        let currentVehicleType = null;

        let dateTotals = { parking: 0, nightAmount: 0, tax: 0, roundOff: 0, total: 0, count: 0 };
        let gateTotals = { parking: 0, nightAmount: 0, tax: 0, roundOff: 0, total: 0, count: 0 };
        let operatorTotals = {
            parking: 0,
            nightAmount: 0,
            tax: 0,
            roundOff: 0,
            total: 0,
            count: 0,
        };
        let vehicleTypeTotals = {
            parking: 0,
            nightAmount: 0,
            tax: 0,
            roundOff: 0,
            total: 0,
            count: 0,
        };

        let vehicleTypeCount = 0;

        const pushVehicleTotal = () => {
            if (currentVehicleType !== null) {
                allRows.push({
                    type: "total-vt",
                    vtName: currentVehicleType,
                    ...vehicleTypeTotals,
                    date: currentDate,
                    gate: currentGate,
                    op: currentOperator,
                });
                vehicleTypeTotals = {
                    parking: 0,
                    nightAmount: 0,
                    tax: 0,
                    roundOff: 0,
                    total: 0,
                    count: 0,
                };
                vehicleTypeCount = 0;
            }
        };

        const pushOperatorTotal = () => {
            if (currentOperator !== null) {
                allRows.push({
                    type: "total-op",
                    opName: currentOperator,
                    ...operatorTotals,
                    date: currentDate,
                    gate: currentGate,
                });
                operatorTotals = {
                    parking: 0,
                    nightAmount: 0,
                    tax: 0,
                    roundOff: 0,
                    total: 0,
                    count: 0,
                };
            }
        };

        const pushGateTotal = () => {
            if (currentGate !== null) {
                allRows.push({
                    type: "total-gate",
                    gateName: currentGate,
                    ...gateTotals,
                    date: currentDate,
                });
                gateTotals = {
                    parking: 0,
                    nightAmount: 0,
                    tax: 0,
                    roundOff: 0,
                    total: 0,
                    count: 0,
                };
            }
        };

        const pushDateTotal = () => {
            if (currentDate !== null) {
                allRows.push({
                    type: "total-date",
                    dateStr: currentDate,
                    ...dateTotals,
                });
                dateTotals = {
                    parking: 0,
                    nightAmount: 0,
                    tax: 0,
                    roundOff: 0,
                    total: 0,
                    count: 0,
                };
            }
        };

        data.forEach((item, index) => {
            const itemDate = format(new Date(item.Exit_Gate_DTM), "dd MMM yyyy");
            const itemGate = item.Exit_Gate_Name || "--";
            const itemOperator = item.Operator_Name || "--";
            const itemVehicleType = item.Vehicle_TYPE || "--";

            // When group changes, push subtotals from bottom up
            if (currentDate !== null && currentDate !== itemDate) {
                pushVehicleTotal();
                pushOperatorTotal();
                pushGateTotal();
                pushDateTotal();
            } else if (currentGate !== null && currentGate !== itemGate) {
                pushVehicleTotal();
                pushOperatorTotal();
                pushGateTotal();
            } else if (currentOperator !== null && currentOperator !== itemOperator) {
                pushVehicleTotal();
                pushOperatorTotal();
            } else if (currentVehicleType !== null && currentVehicleType !== itemVehicleType) {
                pushVehicleTotal();
            }

            currentDate = itemDate;
            currentGate = itemGate;
            currentOperator = itemOperator;
            currentVehicleType = itemVehicleType;

            vehicleTypeCount++;

            const accum = (totals) => {
                totals.parking += item.Parking_Amount;
                totals.nightAmount += item.Night_Amount;
                totals.tax += item.Tax_Amount;
                totals.roundOff += item.Round_Off || 0;
                totals.total += item.Total_Amount;
                totals.count += 1;
            };

            accum(dateTotals);
            accum(gateTotals);
            accum(operatorTotals);
            accum(vehicleTypeTotals);

            allRows.push({
                type: "data",
                ...item,
                itemDate,
                itemGate,
                itemOperator,
                itemVehicleType,
                srNo: vehicleTypeCount,
            });

            if (index === data.length - 1) {
                pushVehicleTotal();
                pushOperatorTotal();
                pushGateTotal();
                pushDateTotal();
            }
        });

        // 2. Calculate spans
        for (let i = 0; i < allRows.length; i++) {
            const row = allRows[i];
            if (row.type === "data") {
                // Date Span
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

                // Gate Span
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

                // Operator Span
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
                            if (
                                allRows[j].type !== "total-op" &&
                                allRows[j].type !== "total-gate" &&
                                allRows[j].type !== "total-date"
                            )
                                span++;
                            else break;
                        } else break;
                    }
                    row.opSpan = span;
                }

                // Vehicle Type Span
                if (
                    i === 0 ||
                    allRows[i - 1].itemVehicleType !== row.itemVehicleType ||
                    allRows[i - 1].itemOperator !== row.itemOperator ||
                    allRows[i - 1].itemGate !== row.itemGate ||
                    allRows[i - 1].itemDate !== row.itemDate ||
                    allRows[i - 1].type === "total-vt"
                ) {
                    let span = 0;
                    for (let j = i; j < allRows.length; j++) {
                        if (
                            (allRows[j].itemVehicleType === row.itemVehicleType ||
                                allRows[j].vtName === row.itemVehicleType) &&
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
                    row.vtSpan = span;
                }
            }
        }

        // 3. Render
        let dateSpanLeft = 0;
        let gateSpanLeft = 0;
        let opSpanLeft = 0;
        let vtSpanLeft = 0;

        return allRows.map((row, index) => {
            const cells = [];

            // Date Column
            if (dateSpanLeft === 0 && row.dateSpan) {
                cells.push(
                    <td
                        key="date"
                        rowSpan={row.dateSpan}
                        className="border-r border-b px-2 py-1 text-[10px] text-center bg-card align-middle font-medium"
                    >
                        {row.itemDate}
                    </td>
                );
                dateSpanLeft = row.dateSpan;
            }
            if (dateSpanLeft > 0) dateSpanLeft--;

            // Gate Column
            if (gateSpanLeft === 0 && row.gateSpan) {
                cells.push(
                    <td
                        key="gate"
                        rowSpan={row.gateSpan}
                        className="border-r border-b px-2 py-1 text-[10px] text-center bg-card align-middle font-medium"
                    >
                        {row.itemGate}
                    </td>
                );
                gateSpanLeft = row.gateSpan;
            }
            if (gateSpanLeft > 0) gateSpanLeft--;

            // Operator Column
            if (opSpanLeft === 0 && row.opSpan) {
                cells.push(
                    <td
                        key="op"
                        rowSpan={row.opSpan}
                        className="border-r border-b px-2 py-1 text-[10px] text-center bg-card align-middle font-medium"
                    >
                        {row.itemOperator}
                    </td>
                );
                opSpanLeft = row.opSpan;
            }
            if (opSpanLeft > 0) opSpanLeft--;

            // Vehicle Type Column
            if (vtSpanLeft === 0 && row.vtSpan) {
                cells.push(
                    <td
                        key="vt"
                        rowSpan={row.vtSpan}
                        className="border-r border-b px-2 py-1 text-[10px] text-center bg-card align-middle font-medium"
                    >
                        {row.itemVehicleType}
                    </td>
                );
                vtSpanLeft = row.vtSpan;
            }
            if (vtSpanLeft > 0) vtSpanLeft--;

            if (row.type === "data") {
                return (
                    <tr
                        key={`row-${index}`}
                        className="hover:bg-accent/30 transition-colors border-b"
                    >
                        {cells}
                        <td className="border-r px-2 py-1 text-[10px] text-center">{row.srNo}</td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">
                            {row.Transaction_Type ? row.Transaction_Type.toUpperCase() : "--"}
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">
                            {row.Parking_Amount.toFixed(2)}
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">
                            {row.Night_Count || 0}
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">
                            {row.Night_Amount.toFixed(2)}
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">
                            {row.Tax_Amount.toFixed(2)}
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">
                            {(row.Round_Off || 0).toFixed(2)}
                        </td>
                        <td className="px-2 py-1 text-[10px] text-center font-bold">
                            {row.Total_Amount.toFixed(2)}
                        </td>
                    </tr>
                );
            } else if (row.type === "total-vt") {
                return (
                    <tr key={`row-${index}`} className="bg-muted/5 font-bold border-b">
                        {cells}
                        <td colSpan="2" className="border-r px-2 py-1 text-[10px] text-center bg-muted/10 uppercase">
                            TOTAL
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">{row.count}</td>
                        <td colSpan="5" className="border-r px-2 py-1 text-[10px] text-right"></td>
                        <td className="px-2 py-1 text-[10px] text-center bg-muted/20">
                            {row.total.toFixed(2)}
                        </td>
                    </tr>
                );
            } else if (row.type === "total-op") {
                return (
                    <tr key={`row-${index}`} className="bg-muted/10 font-bold border-b">
                        {cells}
                        <td
                            colSpan="2"
                            className="border-r px-2 py-1 text-[10px] text-center bg-muted/10 uppercase"
                        >
                            TOTAL
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">{row.count}</td>
                        <td
                            colSpan="4"
                            className="border-r px-2 py-1 text-[10px] text-right italic"
                        >
                            [ {row.opName} ] :
                        </td>
                        <td className="px-2 py-1 text-[10px] text-center bg-muted/30">
                            {row.total.toFixed(2)}
                        </td>
                    </tr>
                );
            } else if (row.type === "total-gate") {
                return (
                    <tr key={`row-${index}`} className="bg-muted/20 font-bold border-b">
                        {cells}
                        <td
                            colSpan="2"
                            className="border-r px-2 py-1 text-[10px] text-center bg-muted/10 uppercase"
                        >
                            TOTAL
                        </td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">{row.count}</td>
                        <td
                            colSpan="4"
                            className="border-r px-2 py-1 text-[10px] text-right italic"
                        >
                            [ {row.gateName} ] :
                        </td>
                        <td className="px-2 py-1 text-[10px] text-center bg-muted/40">
                            {row.total.toFixed(2)}
                        </td>
                    </tr>
                );
            } else if (row.type === "total-date") {
                return (
                    <tr key={`row-${index}`} className="bg-muted/40 font-bold border-b">
                        <td colSpan="1" className="border-r bg-muted/10"></td>
                        <td className="border-r px-2 py-1 text-[10px] text-center bg-muted/20 uppercase">
                            TOTAL
                        </td>
                        <td colSpan="3" className="border-r bg-muted/10"></td>
                        <td className="border-r px-2 py-1 text-[10px] text-center">{row.count}</td>
                        <td
                            colSpan="4"
                            className="border-r px-2 py-1 text-[10px] text-right italic"
                        >
                            [ {row.dateStr} ] :
                        </td>
                        <td className="px-2 py-1 text-[10px] text-center bg-muted/60">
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
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center px-2 py-2 border rounded-lg bg-card mb-2 shadow-sm">
                        <div className="text-xs text-muted-foreground">
                            Page <span className="font-medium text-foreground">{currentPage}</span>{" "}
                            of <span className="font-medium text-foreground">{totalPages}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                            <button
                                onClick={() => setCurrentPage(1)}
                                disabled={currentPage <= 1}
                                className="h-7 w-7 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50 text-xs"
                            >
                                «
                            </button>
                            <button
                                onClick={() => setCurrentPage(currentPage - 1)}
                                disabled={currentPage <= 1}
                                className="h-7 w-7 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50 text-xs"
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
                                                className={`h-7 w-7 text-[10px] flex items-center justify-center rounded border ${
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
                                className="h-7 w-7 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50 text-xs"
                            >
                                ›
                            </button>
                            <button
                                onClick={() => setCurrentPage(totalPages)}
                                disabled={currentPage >= totalPages}
                                className="h-7 w-7 flex items-center justify-center rounded border bg-background hover:bg-accent disabled:opacity-50 text-xs"
                            >
                                »
                            </button>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Print"
                            onClick={handlePrint}
                            disabled={loading.print}
                        >
                            {loading.print ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            ) : (
                                <Printer className="h-4 w-4" />
                            )}
                            <span className="sr-only">Print</span>
                        </Button>
                    </div>
                    <div className="flex-1 overflow-auto border rounded-lg bg-card shadow-sm">
                        <table className="min-w-full text-sm text-left border-collapse">
                            <thead className="bg-muted/50 text-muted-foreground font-bold border-b sticky top-0 z-10">
                                <tr>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Date
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Exit Gate
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Operator
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Vehicle Type
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Sr.
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Trans. Type
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Parking Amount
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Night Count
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Night Amount
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Tax Amount
                                    </th>
                                    <th className="border-r px-2 py-2 text-center text-[10px] uppercase">
                                        Round Off
                                    </th>
                                    <th className="px-2 py-2 text-center text-[10px] uppercase">
                                        Total Amount
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-card">{renderTableBody()}</tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
};

export default GateWiseSummary;
