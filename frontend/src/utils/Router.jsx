import { Routes, Route } from "react-router";
import Login from "../pages/Login";
import ProtectedRoute from "./ProtectedRoute";
import Dashboard from "../pages/Dashboard";
import Layout from "../components/Layout";
import TransactionDetails from "../pages/TransactionDetails";
import TransactionInfo from "../pages/TransactionInfo";
import ExitPending from "../pages/ExitPending";
import GateWiseCollection from "../pages/GateWiseCollection";
import ComputerStatus from "../pages/ComputerStatus";
import GateStatus from "../pages/GateStatus";
import GateUser from "../pages/GateUser";
import ComputerUser from "../pages/ComputerUser";
import GateWiseSummary from "../pages/GateWiseSummary";

import NotFound from "../pages/NotFound";
import ManualOpens from "../pages/ManualOpens";

const Router = () => {
    return (
        <Routes>
            <Route path="/" element={<Login />} />

            <Route
                element={
                    <ProtectedRoute>
                        <Layout />
                    </ProtectedRoute>
                }
            >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route
                    path="/reports/transaction-details"
                    element={<TransactionDetails />}
                />
                <Route
                    path="/reports/transaction-info"
                    element={<TransactionInfo />}
                />
                <Route path="/reports/manual-opens" element={<ManualOpens />} />
                <Route path="/reports/exit-pending" element={<ExitPending />} />
                <Route
                    path="/reports/gate-collection-details"
                    element={<GateWiseCollection />}
                />
                <Route
                    path="/reports/gate-collection-summary"
                    element={<GateWiseSummary />}
                />

                <Route path="/reports/gate-user" element={<GateUser />} />
                <Route
                    path="/reports/computer-user"
                    element={<ComputerUser />}
                />
                <Route
                    path="/reports/computer-status"
                    element={<ComputerStatus />}
                />
                <Route path="/reports/gate-status" element={<GateStatus />} />
            </Route>

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
};

export default Router;
