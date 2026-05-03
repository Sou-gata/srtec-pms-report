import { useContext } from "react";
import { Context } from "./Context";
import { Navigate } from "react-router";

const ProtectedRoute = ({ children }) => {
    const { user, loading } = useContext(Context);

    if (loading) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-background">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (user != null) {
        return children;
    } else {
        return <Navigate to="/" replace={true} />;
    }
};

export default ProtectedRoute;
