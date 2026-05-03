import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { Outlet } from "react-router";
import { motion } from "framer-motion";
import { Toaster } from "react-hot-toast";

const Layout = () => {
    const [isExpanded, setIsExpanded] = useState(true);

    return (
        <div className="flex min-h-screen max-h-screen overflow-hidden bg-background">
            <Sidebar isExpanded={isExpanded} setIsExpanded={setIsExpanded} />

            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <Header isSidebarExpanded={isExpanded} setIsSidebarExpanded={setIsExpanded} />

                <main className="flex-1 p-4 h-[calc(100vh-64px)] overflow-y-auto bg-gray-100">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className="w-full"
                    >
                        <Outlet />
                    </motion.div>
                </main>
            </div>
            <Toaster />
        </div>
    );
};

export default Layout;
