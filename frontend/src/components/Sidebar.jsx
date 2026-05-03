import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    LayoutDashboard,
    FileText,
    Settings,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    LogOut,
    List,
    Info,
    Car,
    BarChart2,
    User,
    Monitor,
    Activity,
    ShieldCheck,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { useContext } from "react";
import { Context } from "../utils/Context";
import apiService from "../utils/apiService";

const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
    {
        icon: FileText,
        label: "Reports",
        subGroups: [
            {
                label: "Collection",
                icon: List,
                items: [
                    {
                        label: "Transaction Details",
                        path: "/reports/transaction-details",
                        icon: List,
                    },
                    { label: "Transaction Info", path: "/reports/transaction-info", icon: Info },
                    { label: "Vehicle Info", path: "/reports/vehicle-info", icon: Car },
                    {
                        label: "Gate Wise Collection",
                        path: "/reports/gate-collection-details",
                        icon: FileText,
                    },
                    {
                        label: "Gate Wise Summary",
                        path: "/reports/gate-collection-summary",
                        icon: BarChart2,
                    },
                ],
            },
            {
                label: "Equipment Status",
                icon: FileText,
                items: [
                    { label: "Computer Status", path: "/reports/computer-status", icon: Activity },
                    { label: "Gate Status", path: "/reports/gate-status", icon: ShieldCheck },
                ],
            },
            {
                label: "Login/Logout Details",
                icon: User,
                items: [
                    { label: "Gate User", path: "/reports/gate-user", icon: User },
                    { label: "Computer User", path: "/reports/computer-user", icon: Monitor },
                ],
            },
        ],
    },
    {
        icon: Settings,
        label: "Configurations",
        onClick: () => {
            console.log("Configurations");
        },
    },
];

const Sidebar = ({ isExpanded, setIsExpanded }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const { setUser } = useContext(Context);
    const [openSubmenu, setOpenSubmenu] = useState(null);
    const [openSubGroup, setOpenSubGroup] = useState(null);

    const toggleSidebar = () => setIsExpanded(!isExpanded);

    const handleItemClick = (item) => {
        if (item.subItems || item.subGroups) {
            if (!isExpanded) setIsExpanded(true);
            setOpenSubmenu(openSubmenu === item.label ? null : item.label);
        } else if (item.path) {
            navigate(item.path);
        } else if (item.onClick) {
            item.onClick();
        }
    };

    const handleSubGroupClick = (subGroup) => {
        setOpenSubGroup(openSubGroup === subGroup.label ? null : subGroup.label);
    };

    const handleLogout = async () => {
        try {
            const res = await apiService.post("/users/logout");
            if (res.success) {
                localStorage.removeItem("user");
                localStorage.removeItem("token");
                setUser(null);
                navigate("/", { replace: true });
            }
        } catch (error) {
            console.log(error);
        }
    };

    return (
        <motion.div
            initial={false}
            animate={{ width: isExpanded ? 260 : 70 }}
            className="h-screen bg-sidebar/50 backdrop-blur-xl border-r border-sidebar-border flex flex-col transition-colors duration-300 relative z-20"
        >
            {/* Logo Section */}
            <div className="h-20 flex items-center px-3 overflow-hidden">
                <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-primary to-indigo-600 flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
                    <span className="text-primary-foreground font-black text-2xl">S</span>
                </div>
                <AnimatePresence>
                    {isExpanded && (
                        <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="ml-3 font-bold text-lg whitespace-nowrap text-sidebar-foreground"
                        >
                            SRTEC PMS
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>

            {/* Menu Items */}
            <nav className="flex-1 px-2 py-4 space-y-2 overflow-y-auto overflow-x-hidden custom-scrollbar">
                {menuItems.map((item) => {
                    // Check active state
                    let isActive = location.pathname === item.path;
                    if (item.subItems) {
                        isActive = isActive || location.pathname.startsWith(item.path);
                    }
                    if (item.subGroups) {
                        isActive =
                            isActive ||
                            item.subGroups.some((sg) =>
                                sg.items.some((si) => location.pathname === si.path)
                            );
                    }

                    const isSubmenuOpen = openSubmenu === item.label;

                    return (
                        <div key={item.label} className="space-y-1">
                            <button
                                onClick={() => handleItemClick(item)}
                                className={`w-full cursor-pointer flex items-center p-3.5 ps-4 rounded-md transition-all duration-300 group relative ${
                                    isActive && !item.subItems && !item.subGroups
                                        ? "bg-linear-to-r from-primary/15 to-indigo-500/10 text-primary shadow-sm"
                                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                                }`}
                            >
                                <item.icon
                                    size={22}
                                    className={`shrink-0 transition-colors ${isActive ? "text-primary" : "group-hover:text-primary/70"}`}
                                />
                                <AnimatePresence>
                                    {isExpanded && (
                                        <motion.div
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -10 }}
                                            className="flex-1 flex items-center justify-between ml-4"
                                        >
                                            <span className="font-medium whitespace-nowrap">
                                                {item.label}
                                            </span>
                                            {(item.subItems || item.subGroups) && (
                                                <motion.div
                                                    animate={{
                                                        rotate: isSubmenuOpen ? 180 : 0,
                                                    }}
                                                    transition={{ duration: 0.2 }}
                                                >
                                                    <ChevronDown size={16} className="opacity-50" />
                                                </motion.div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {!isExpanded && (
                                    <div className="absolute left-full ml-4 px-2 py-1 bg-primary text-primary-foreground text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 whitespace-nowrap z-50">
                                        {item.label}
                                    </div>
                                )}
                            </button>

                            {/* Submenu/SubGroups Items */}
                            <AnimatePresence>
                                {isExpanded && isSubmenuOpen && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="mt-1 space-y-1 ml-4 pl-4 border-l border-sidebar-border/50">
                                            {/* Render flat subItems if any */}
                                            {item.subItems &&
                                                item.subItems.map((subItem) => {
                                                    const isSubActive =
                                                        location.pathname === subItem.path;
                                                    return (
                                                        <button
                                                            key={subItem.path}
                                                            onClick={() => navigate(subItem.path)}
                                                            className={`w-full cursor-pointer flex items-center p-2.5 rounded-md transition-all duration-200 group ${
                                                                isSubActive
                                                                    ? "text-primary bg-primary/5"
                                                                    : "text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/30"
                                                            }`}
                                                        >
                                                            {subItem.icon && (
                                                                <subItem.icon
                                                                    size={18}
                                                                    className={`mr-3 transition-colors ${
                                                                        isSubActive
                                                                            ? "text-primary"
                                                                            : "group-hover:text-primary/50"
                                                                    }`}
                                                                />
                                                            )}
                                                            <span className="text-sm font-medium">
                                                                {subItem.label}
                                                            </span>
                                                        </button>
                                                    );
                                                })}

                                            {/* Render SubGroups */}
                                            {item.subGroups &&
                                                item.subGroups.map((subGroup) => {
                                                    const isGroupOpen =
                                                        openSubGroup === subGroup.label;
                                                    const isGroupActive = subGroup.items.some(
                                                        (si) => location.pathname === si.path
                                                    );

                                                    return (
                                                        <div
                                                            key={subGroup.label}
                                                            className="space-y-1 mt-2"
                                                        >
                                                            <button
                                                                onClick={() =>
                                                                    handleSubGroupClick(subGroup)
                                                                }
                                                                className={`w-full cursor-pointer flex items-center p-2.5 rounded-md transition-all duration-200 group ${
                                                                    isGroupActive || isGroupOpen
                                                                        ? "text-sidebar-foreground font-semibold"
                                                                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                                                                }`}
                                                            >
                                                                {subGroup.icon && (
                                                                    <subGroup.icon
                                                                        size={16}
                                                                        className={`mr-2 ${isGroupActive ? "text-primary" : "opacity-70"}`}
                                                                    />
                                                                )}
                                                                <span className="text-sm flex-1 text-left">
                                                                    {subGroup.label}
                                                                </span>
                                                                <motion.div
                                                                    animate={{
                                                                        rotate: isGroupOpen
                                                                            ? 180
                                                                            : 0,
                                                                    }}
                                                                >
                                                                    <ChevronDown
                                                                        size={14}
                                                                        className="opacity-50"
                                                                    />
                                                                </motion.div>
                                                            </button>

                                                            <AnimatePresence>
                                                                {isGroupOpen && (
                                                                    <motion.div
                                                                        initial={{
                                                                            height: 0,
                                                                            opacity: 0,
                                                                        }}
                                                                        animate={{
                                                                            height: "auto",
                                                                            opacity: 1,
                                                                        }}
                                                                        exit={{
                                                                            height: 0,
                                                                            opacity: 0,
                                                                        }}
                                                                        className="overflow-hidden"
                                                                    >
                                                                        <div className="space-y-1 ml-4 pl-3 border-l border-sidebar-border/30">
                                                                            {subGroup.items.map(
                                                                                (si) => {
                                                                                    const isItemActive =
                                                                                        location.pathname ===
                                                                                        si.path;
                                                                                    return (
                                                                                        <button
                                                                                            key={
                                                                                                si.path
                                                                                            }
                                                                                            onClick={() =>
                                                                                                navigate(
                                                                                                    si.path
                                                                                                )
                                                                                            }
                                                                                            className={`w-full cursor-pointer flex items-center p-2 rounded-md transition-all duration-200 group ${
                                                                                                isItemActive
                                                                                                    ? "text-primary bg-primary/5"
                                                                                                    : "text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/30"
                                                                                            }`}
                                                                                        >
                                                                                            {si.icon && (
                                                                                                <si.icon
                                                                                                    size={
                                                                                                        14
                                                                                                    }
                                                                                                    className={`mr-2 ${isItemActive ? "text-primary" : "group-hover:text-primary/50"}`}
                                                                                                />
                                                                                            )}
                                                                                            <span className="text-xs font-medium">
                                                                                                {
                                                                                                    si.label
                                                                                                }
                                                                                            </span>
                                                                                        </button>
                                                                                    );
                                                                                }
                                                                            )}
                                                                        </div>
                                                                    </motion.div>
                                                                )}
                                                            </AnimatePresence>
                                                        </div>
                                                    );
                                                })}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    );
                })}
            </nav>

            {/* Bottom Section (User/Logout) */}
            <div className="p-0 border-t border-sidebar-border">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center rounded-none p-3 text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive transition-all duration-200"
                >
                    <LogOut size={22} className="shrink-0" />
                    <AnimatePresence>
                        {isExpanded && (
                            <motion.span
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                className="ml-4 font-medium whitespace-nowrap"
                            >
                                Logout
                            </motion.span>
                        )}
                    </AnimatePresence>
                </button>
            </div>

            {/* Toggle Button */}
            <button
                onClick={toggleSidebar}
                className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:scale-110 transition-transform z-30"
            >
                {isExpanded ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
        </motion.div>
    );
};

export default Sidebar;
