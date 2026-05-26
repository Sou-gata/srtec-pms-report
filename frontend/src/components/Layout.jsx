import React, { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { Outlet } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Toaster } from "react-hot-toast";

const Layout = () => {
    const [isDesktop, setIsDesktop] = useState(() => {
        if (typeof window !== "undefined") {
            return window.innerWidth >= 1024;
        }
        return true;
    });
    const [isExpanded, setIsExpanded] = useState(() => {
        if (typeof window !== "undefined") {
            return window.innerWidth >= 1024;
        }
        return true;
    });

    useEffect(() => {
        const handleResize = () => {
            const desktop = window.innerWidth >= 1024;
            setIsDesktop(desktop);
            // Auto collapse/expand on window resize transition
            setIsExpanded(desktop);
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    return (
        <div className="flex min-h-screen max-h-screen overflow-hidden bg-background relative">
            {/* Mobile/Tablet Drawer Backdrop */}
            <AnimatePresence>
                {!isDesktop && isExpanded && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsExpanded(false)}
                        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 cursor-pointer"
                    />
                )}
            </AnimatePresence>

            <Sidebar
                isExpanded={isExpanded}
                setIsExpanded={setIsExpanded}
                isDesktop={isDesktop}
            />

            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <Header
                    isSidebarExpanded={isExpanded}
                    setIsSidebarExpanded={setIsExpanded}
                />

                <main className="flex-1 p-4 h-[calc(100vh-64px)] overflow-y-auto bg-muted/30 dark:bg-background">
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
            <Toaster position="top-right" />
        </div>
    );
};

export default Layout;
