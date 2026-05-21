import { useState, useEffect, useCallback, useContext } from "react";
import TransactionFilter from "../components/TransactionFilter";
import PaginationTable from "../components/PaginationTable";
import apiService from "../utils/apiService";
import { Context } from "../utils/Context";
import toaster from "../utils/toaster";
import { formatTimestamp } from "../utils/helperFunctions";
import { Spinner } from "../components/ui/spinner";

const GateUser = () => {
    const { user, rowsPerPageMap, setRowsPerPage } = useContext(Context);
    const rowsPerPage = rowsPerPageMap["GateUser"] || 10;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const initialFilters = {
        gate: "",
        entryGate: "",
        exitGate: "",
        vehicleType: "",
        operator: "",
        vehicleNo: "",
        ticketNo: "",
        transactionType: "entry-exit",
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
    const [loading, setLoading] = useState({ table: false, print: false });
    const [sortConfig, setSortConfig] = useState({ key: "LogIn_DTM", direction: "desc" });

    const handleReset = () => {
        setFilters(initialFilters);
        setCurrentPage(1);
    };

    const fetchGateUsers = useCallback(async () => {
        setLoading((prev) => ({ ...prev, table: true }));
        try {
            const params = {
                ...filters,
                page: currentPage,
                limit: rowsPerPage,
                agencyId: user?.Agency_ID || 1,
                fromDate: filters.entryFromDate?.toISOString(),
                toDate: filters.entryToDate?.toISOString(),
                gate: filters.gate,
                sortBy: sortConfig.key,
                sortOrder: sortConfig.direction,
            };

            const response = await apiService.get("/reports/gate-user", { params });
            if (response?.success) {
                setData(response.data.data);
                setTotalPages(response.data.pagination.totalPages);
            }
        } catch (error) {
            console.error("Error fetching gate users:", error);
            toaster("error", "Failed to fetch gate user details");
        } finally {
            setLoading((prev) => ({ ...prev, table: false }));
        }
    }, [filters, currentPage, user?.Agency_ID, sortConfig, rowsPerPage]);

    useEffect(() => {
        fetchGateUsers();
    }, [fetchGateUsers]);

    const columns = [
        { key: "SrNo", header: "SR.", isShortable: false },
        {
            key: "LogIn_DTM",
            header: (
                <p>
                    LOGIN
                    <br />
                    DATE/TIME
                </p>
            ),
            isShortable: true,
        },
        {
            key: "LogOut_DTM",
            header: (
                <p>
                    LOGOUT
                    <br />
                    DATE/TIME
                </p>
            ),
            isShortable: true,
        },
        {
            key: "Session_Duration",
            header: (
                <p>
                    SESSION
                    <br />
                    DURATION
                </p>
            ),
            isShortable: false,
        },
        { key: "User_Name", header: "USER / OPERATOR", isShortable: true },
        { key: "Gate_Code", header: "CODE", isShortable: true },
        { key: "Gate_Name", header: "GATE NAME", isShortable: true },
        { key: "Gate_Direction", header: "DIRECTION", isShortable: true },
        { key: "Gate_SN", header: "GATE S/N", isShortable: true },
        {
            key: "Gate_App_Version",
            header: (
                <p>
                    APP.
                    <br />
                    VERSION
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
        fetchGateUsers();
    };

    useEffect(() => {
        const t = data.map((d, i) => {
            return {
                ...d,
                SrNo: rowsPerPage * (currentPage - 1) + (i + 1),
                LogIn_DTM: d.LogIn_DTM ? formatTimestamp(d.LogIn_DTM) : "--",
                LogOut_DTM: d.LogOut_DTM ? formatTimestamp(d.LogOut_DTM) : "--",
                Session_Duration: d.Session_Duration || "00:00:00",
                Gate_App_Version: (
                    <div className="w-full h-full text-center text-black font-semibold">
                        {d.Gate_App_Version || "--"}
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

    return (
        <div className="p-1 flex flex-col">
            <TransactionFilter
                value={filters}
                onChange={handleFilterChange}
                onClickFilter={handleApplyFilter}
                onReset={handleReset}
                showExitGate={false}
                showEntryGate={false}
                showGate={true}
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
                    onPrintClick={() => {
                        console.log("printing");
                    }}
                    isPrintLoading={loading.print}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(val) => {
                        setRowsPerPage("GateUser", val);
                        setCurrentPage(1);
                    }}
                />
            )}
        </div>
    );
};

export default GateUser;
