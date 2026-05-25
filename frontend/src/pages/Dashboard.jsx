import { useContext, useEffect, useState } from "react";
import {
    Activity,
    Car,
    CreditCard,
    MonitorSpeaker,
    Info,
    RotateCw,
} from "lucide-react";
import { GiGate } from "react-icons/gi";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    Legend,
} from "recharts";
import apiService from "../utils/apiService";
import toaster from "../utils/toaster";
import { Context } from "../utils/Context";
import { Button } from "../components/ui/button";
import {
    formatCurrency,
    formatDateTime,
    formatDate,
} from "../utils/helperFunctions";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "../components/ui/popover";

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const { agency } = useContext(Context);

    const CHART_COLORS = [
        "#3b82f6",
        "#10b981",
        "#f59e0b",
        "#ef4444",
        "#8b5cf6",
        "#ec4899",
        "#06b6d4",
    ];

    const fetchDashboardStats = async (showFullLoader = false) => {
        try {
            if (showFullLoader) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }
            const now = new Date();
            const startDate = new Date();
            startDate.setHours(0, 0, 0, 0);
            const endDate = now;

            const params = {
                agencyId: agency?.Agency_ID,
                startDate,
                endDate,
            };

            const response = await apiService.get("/reports/dashboard-stats", {
                params,
            });
            setStats(response.data);
        } catch (error) {
            console.error("Failed to fetch dashboard stats", error);
            toaster("error", "Failed to load dashboard data");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (agency?.Agency_ID) {
            fetchDashboardStats(true);
        }
    }, [agency?.Agency_ID]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full min-h-125">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!stats) return null;

    // Card Component
    const StatCard = ({ title, value, icon: Icon, colorClass }) => (
        <div className="bg-card text-card-foreground rounded-xl shadow-sm border border-border p-6 flex items-center justify-between transition-all hover:shadow-md">
            <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                    {title}
                </p>
                <h3 className="text-2xl font-bold text-foreground">{value}</h3>
            </div>
            <div className={`p-4 rounded-full ${colorClass}`}>
                <Icon size={24} className="text-white" />
            </div>
        </div>
    );

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-8">
            {/* Top Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Today's Revenue"
                    value={formatCurrency(stats.todayRevenue)}
                    icon={CreditCard}
                    colorClass="bg-emerald-500"
                />
                <StatCard
                    title="Today's Transactions"
                    value={stats.todayTransactions.toLocaleString()}
                    icon={Activity}
                    colorClass="bg-blue-500"
                />
                <StatCard
                    title="Active Gates"
                    value={stats.activeGates}
                    icon={MonitorSpeaker}
                    colorClass="bg-orange-500"
                />
                <StatCard
                    title="Manual Opens"
                    value={stats.manualOpen}
                    icon={GiGate}
                    colorClass="bg-red-500"
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Chart */}
                <div className="bg-card text-card-foreground rounded-xl shadow-sm border border-border p-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4">
                        Revenue Trend (Last 7 Days)
                    </h3>
                    <div className="h-50 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={stats.weeklyStats}
                                margin={{
                                    top: 10,
                                    right: 10,
                                    left: 0,
                                    bottom: 0,
                                }}
                            >
                                <defs>
                                    <linearGradient
                                        id="colorRevenue"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor="#10b981"
                                            stopOpacity={0.3}
                                        />
                                        <stop
                                            offset="95%"
                                            stopColor="#10b981"
                                            stopOpacity={0}
                                        />
                                    </linearGradient>
                                </defs>
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: "#64748b" }}
                                    dy={10}
                                    tickFormatter={(val) =>
                                        new Date(val).toLocaleDateString(
                                            "en-US",
                                            {
                                                timeZone: "UTC",
                                                weekday: "short",
                                            }
                                        )
                                    }
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: "#64748b" }}
                                    tickFormatter={(val) => `₹${val}`}
                                />
                                <CartesianGrid
                                    vertical={false}
                                    stroke="#e2e8f0"
                                    strokeDasharray="4 4"
                                    className="stroke-border"
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: "var(--card)",
                                        border: "1px solid var(--border)",
                                        borderRadius: "8px",
                                        boxShadow:
                                            "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                    }}
                                    labelStyle={{
                                        color: "var(--card-foreground)",
                                    }}
                                    itemStyle={{
                                        color: "var(--card-foreground)",
                                    }}
                                    formatter={(value) => [
                                        formatCurrency(value),
                                        "Revenue",
                                    ]}
                                    labelFormatter={(label) =>
                                        formatDate(label)
                                    }
                                />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#10b981"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorRevenue)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Transactions Chart */}
                <div className="bg-card text-card-foreground rounded-xl shadow-sm border border-border p-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4">
                        Transactions Trend (Last 7 Days)
                    </h3>
                    <div className="h-50 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={stats.weeklyStats}
                                margin={{
                                    top: 10,
                                    right: 10,
                                    left: 0,
                                    bottom: 0,
                                }}
                            >
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: "#64748b" }}
                                    dy={10}
                                    tickFormatter={(val) =>
                                        new Date(val).toLocaleDateString(
                                            "en-US",
                                            {
                                                timeZone: "UTC",
                                                weekday: "short",
                                            }
                                        )
                                    }
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: "#64748b" }}
                                />
                                <CartesianGrid
                                    vertical={false}
                                    stroke="#e2e8f0"
                                    strokeDasharray="4 4"
                                    className="stroke-border"
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: "var(--card)",
                                        border: "1px solid var(--border)",
                                        borderRadius: "8px",
                                        boxShadow:
                                            "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                    }}
                                    labelStyle={{
                                        color: "var(--card-foreground)",
                                    }}
                                    itemStyle={{
                                        color: "var(--card-foreground)",
                                    }}
                                    cursor={{
                                        fill: "rgba(241, 245, 249, 0.5)",
                                    }}
                                    labelFormatter={(label) =>
                                        formatDate(label)
                                    }
                                />
                                <Bar
                                    dataKey="transactions"
                                    fill="#3b82f6"
                                    radius={[4, 4, 0, 0]}
                                    barSize={32}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Vehicle Distribution Chart */}
                <div className="bg-card text-card-foreground rounded-xl shadow-sm border border-border p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-foreground">
                            Today's Vehicle Distribution
                        </h3>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground cursor-pointer flex items-center justify-center p-0"
                                >
                                    <Info className="h-4 w-4" />
                                    <span className="sr-only">Info</span>
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-64 p-4">
                                <div className="space-y-3">
                                    <h4 className="font-semibold text-sm leading-none">
                                        Vehicle Legend & Counts
                                    </h4>
                                    <div className="space-y-2 pt-1">
                                        {stats.vehicleStats &&
                                        stats.vehicleStats.length > 0 ? (
                                            stats.vehicleStats.map(
                                                (entry, index) => (
                                                    <div
                                                        key={index}
                                                        className="flex items-center justify-between text-xs py-0.5"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className="w-3 h-3 rounded-full shrink-0"
                                                                style={{
                                                                    backgroundColor:
                                                                        CHART_COLORS[
                                                                            index %
                                                                                CHART_COLORS.length
                                                                        ],
                                                                }}
                                                            />
                                                            <span className="font-medium text-muted-foreground">
                                                                {
                                                                    entry.vehicleType
                                                                }
                                                            </span>
                                                        </div>
                                                        <span className="font-bold text-foreground">
                                                            {entry.count}
                                                        </span>
                                                    </div>
                                                )
                                            )
                                        ) : (
                                            <p className="text-xs text-muted-foreground text-center py-2">
                                                No vehicle data available
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div className="h-75 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart
                                margin={{
                                    top: 10,
                                    right: 10,
                                    left: 10,
                                    bottom: 0,
                                }}
                            >
                                <Pie
                                    data={stats.vehicleStats}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="vehicleType"
                                    label={({ name, percent, x, y, cx }) => (
                                        <text
                                            x={x}
                                            y={y}
                                            className="fill-muted-foreground"
                                            textAnchor={
                                                x > cx ? "start" : "end"
                                            }
                                            dominantBaseline="central"
                                            fontSize={11}
                                        >
                                            {`${name} (${percent ? (percent * 100).toFixed(0) : 0}%)`}
                                        </text>
                                    )}
                                >
                                    {stats.vehicleStats?.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={
                                                CHART_COLORS[
                                                    index % CHART_COLORS.length
                                                ]
                                            }
                                        />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: "var(--card)",
                                        border: "1px solid var(--border)",
                                        borderRadius: "8px",
                                        boxShadow:
                                            "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                    }}
                                    labelStyle={{
                                        color: "var(--card-foreground)",
                                    }}
                                    itemStyle={{
                                        color: "var(--card-foreground)",
                                    }}
                                />
                                {/* <Legend wrapperStyle={{ paddingTop: "20px" }} /> */}
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Gate Collection Table */}
                <div className="bg-card text-card-foreground rounded-xl shadow-sm border border-border flex flex-col overflow-hidden h-98.75">
                    <div className="px-6 py-5 border-b border-border shrink-0">
                        <h3 className="text-lg font-semibold text-foreground">
                            Today's Gate Collection
                        </h3>
                    </div>
                    <div className="overflow-auto flex-1 custom-scrollbar">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground bg-muted/50 uppercase sticky top-0 z-10">
                                <tr>
                                    <th className="px-6 py-4 font-medium">
                                        Gate Name
                                    </th>
                                    <th className="px-6 py-4 font-medium text-right">
                                        Txns
                                    </th>
                                    <th className="px-6 py-4 font-medium text-right">
                                        Collection
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {stats.gateStats?.length > 0 ? (
                                    stats.gateStats.map((gate, idx) => (
                                        <tr
                                            key={idx}
                                            className="hover:bg-muted/50 transition-colors"
                                        >
                                            <td className="px-6 py-4 font-medium text-foreground">
                                                {gate.gateName}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                {gate.transactions.toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4 font-medium text-emerald-600 dark:text-emerald-400 text-right">
                                                {formatCurrency(
                                                    gate.collection
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan="3"
                                            className="px-6 py-8 text-center text-muted-foreground"
                                        >
                                            No collection data for today.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Recent Transactions Table */}
            <div className="bg-card text-card-foreground rounded-xl shadow-sm border border-border overflow-hidden">
                <div className="px-6 py-5 border-b border-border flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-foreground">
                        Recent Transactions
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground bg-muted/50 uppercase">
                            <tr>
                                <th className="px-6 py-4 font-medium">
                                    Ticket No
                                </th>
                                <th className="px-6 py-4 font-medium">
                                    Vehicle No
                                </th>
                                <th className="px-6 py-4 font-medium">Type</th>
                                <th className="px-6 py-4 font-medium">
                                    Entry Time
                                </th>
                                <th className="px-6 py-4 font-medium">
                                    Amount
                                </th>
                                <th className="px-6 py-4 font-medium">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {stats.recentTransactions?.length > 0 ? (
                                stats.recentTransactions.map((tx, idx) => (
                                    <tr
                                        key={idx}
                                        className="hover:bg-muted/50 transition-colors"
                                    >
                                        <td className="px-6 py-4 font-medium text-foreground">
                                            {tx.Transaction_ID}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <Car
                                                    size={16}
                                                    className="text-muted-foreground"
                                                />
                                                {tx.Vehicle_No}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {tx.Vehicle_TYPE}
                                        </td>
                                        <td className="px-6 py-4 text-muted-foreground">
                                            {formatDateTime(tx.Entry_Gate_DTM)}
                                        </td>
                                        <td className="px-6 py-4 font-medium text-emerald-600 dark:text-emerald-400">
                                            {formatCurrency(
                                                tx.Total_Amount || 0
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            {tx.Exit_Gate_DTM ? (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                                                    Completed
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                                                    In Premise
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-6 py-8 text-center text-muted-foreground"
                                    >
                                        No recent transactions found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Floating Refresh Button for Tablet and PC */}
            <Button
                onClick={() => fetchDashboardStats(false)}
                disabled={refreshing}
                size="icon"
                className="hidden md:flex fixed bottom-6 right-6 z-40 h-12 w-12 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95 cursor-pointer items-center justify-center border-none"
                title="Refresh Dashboard"
            >
                <RotateCw
                    className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`}
                />
                <span className="sr-only">Refresh</span>
            </Button>
        </div>
    );
};

export default Dashboard;
