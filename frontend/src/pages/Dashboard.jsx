import React, { useEffect, useState } from "react";
import { Activity, Car, CreditCard, Laptop, MonitorSpeaker } from "lucide-react";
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
    LineChart,
    Line,
} from "recharts";
import apiService from "../utils/apiService";
import toaster from "../utils/toaster";

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    const CHART_COLORS = [
        "#3b82f6",
        "#10b981",
        "#f59e0b",
        "#ef4444",
        "#8b5cf6",
        "#ec4899",
        "#06b6d4",
    ];

    useEffect(() => {
        const fetchDashboardStats = async () => {
            try {
                setLoading(true);

                const testDate = "2021-11-10";

                const url = testDate
                    ? `/reports/dashboard-stats?testDate=${testDate}`
                    : "/reports/dashboard-stats";

                const response = await apiService.get(url);
                setStats(response.data);
            } catch (error) {
                console.error("Failed to fetch dashboard stats", error);
                toaster("error", "Failed to load dashboard data");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardStats();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full min-h-[500px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!stats) return null;

    // Formatting currency
    const formatCurrency = (value) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(value);
    };

    // Formatting date as dd/MM/yyyy HH:mm:ss
    const formatDateTime = (dateString) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        const pad = (num) => String(num).padStart(2, "0");
        return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    };

    // Card Component
    const StatCard = ({ title, value, icon: Icon, colorClass }) => (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 flex items-center justify-between transition-all hover:shadow-md">
            <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {title}
                </p>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</h3>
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
                    title="Active Computers"
                    value={stats.activeComputers}
                    icon={Laptop}
                    colorClass="bg-indigo-500"
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Chart */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
                        Revenue Trend (Last 7 Days)
                    </h3>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={stats.weeklyStats}
                                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: "#64748b" }}
                                    dy={10}
                                    tickFormatter={(val) =>
                                        new Date(val).toLocaleDateString("en-US", {
                                            weekday: "short",
                                        })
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
                                />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: "8px",
                                        border: "none",
                                        boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                    }}
                                    formatter={(value) => [formatCurrency(value), "Revenue"]}
                                    labelFormatter={(label) => formatDateTime(label)}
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
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
                        Transactions Trend (Last 7 Days)
                    </h3>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={stats.weeklyStats}
                                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                            >
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: "#64748b" }}
                                    dy={10}
                                    tickFormatter={(val) =>
                                        new Date(val).toLocaleDateString("en-US", {
                                            weekday: "short",
                                        })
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
                                />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: "8px",
                                        border: "none",
                                        boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                    }}
                                    cursor={{ fill: "rgba(241, 245, 249, 0.5)" }}
                                    labelFormatter={(label) => formatDateTime(label)}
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
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
                        Today's Vehicle Distribution
                    </h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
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
                                            className="fill-slate-600 dark:fill-slate-300"
                                            textAnchor={x > cx ? "start" : "end"}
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
                                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: "8px",
                                        border: "none",
                                        boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                    }}
                                />
                                <Legend wrapperStyle={{ paddingTop: "20px" }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Gate Collection Table */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden h-[395px]">
                    <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 shrink-0">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                            Today's Gate Collection
                        </h3>
                    </div>
                    <div className="overflow-auto flex-1 custom-scrollbar">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 uppercase sticky top-0 z-10">
                                <tr>
                                    <th className="px-6 py-4 font-medium">Gate Name</th>
                                    <th className="px-6 py-4 font-medium text-right">Txns</th>
                                    <th className="px-6 py-4 font-medium text-right">Collection</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                {stats.gateStats?.length > 0 ? (
                                    stats.gateStats.map((gate, idx) => (
                                        <tr
                                            key={idx}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        >
                                            <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">
                                                {gate.gateName}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                {gate.transactions.toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4 font-medium text-emerald-600 dark:text-emerald-400 text-right">
                                                {formatCurrency(gate.collection)}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan="3"
                                            className="px-6 py-8 text-center text-slate-500"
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
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                        Recent Transactions
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 uppercase">
                            <tr>
                                <th className="px-6 py-4 font-medium">Ticket No</th>
                                <th className="px-6 py-4 font-medium">Vehicle No</th>
                                <th className="px-6 py-4 font-medium">Type</th>
                                <th className="px-6 py-4 font-medium">Entry Time</th>
                                <th className="px-6 py-4 font-medium">Amount</th>
                                <th className="px-6 py-4 font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {stats.recentTransactions?.length > 0 ? (
                                stats.recentTransactions.map((tx, idx) => (
                                    <tr
                                        key={idx}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">
                                            {tx.Transaction_ID}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <Car size={16} className="text-slate-400" />
                                                {tx.Vehicle_No}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">{tx.Vehicle_TYPE}</td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {formatDateTime(tx.Entry_Gate_DTM)}
                                        </td>
                                        <td className="px-6 py-4 font-medium text-emerald-600 dark:text-emerald-400">
                                            {formatCurrency(tx.Total_Amount || 0)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {tx.Exit_Gate_DTM ? (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300">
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
                                        className="px-6 py-8 text-center text-slate-500"
                                    >
                                        No recent transactions found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
