import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    LayoutDashboard,
    FileText,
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
    X,
} from "lucide-react";
import { LuDoorOpen } from "react-icons/lu";
import { useLocation, useNavigate } from "react-router";
import { useContext } from "react";
import { Context } from "../utils/Context";
import apiService from "../utils/apiService";
import logo from "../assets/logo_2.png";
import {
    Dialog,
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "./ui/dialog";
import { getDateDifferenceInDays } from "../utils/helperFunctions";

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
                    {
                        label: "Transaction Info",
                        path: "/reports/transaction-info",
                        icon: Info,
                    },
                    {
                        label: "Manual Opens",
                        path: "/reports/manual-opens",
                        icon: LuDoorOpen,
                    },
                    {
                        label: "Exit pending",
                        path: "/reports/exit-pending",
                        icon: Car,
                    },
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
                label: "Gate Status",
                path: "/reports/gate-status",
                icon: ShieldCheck,
            },
            {
                label: "Gate User",
                path: "/reports/gate-user",
                icon: User,
            },
            // {
            //     label: "Equipment Status",
            //     icon: FileText,
            //     items: [
            //         {
            //             label: "Computer Status",
            //             path: "/reports/computer-status",
            //             icon: Activity,
            //         },
            //         {
            //             label: "Gate Status",
            //             path: "/reports/gate-status",
            //             icon: ShieldCheck,
            //         },
            //     ],
            // },
            // {
            //     label: "Login/Logout Details",
            //     icon: User,
            //     items: [
            //         {
            //             label: "Gate User",
            //             path: "/reports/gate-user",
            //             icon: User,
            //         },
            //         // {
            //         //     label: "Computer User",
            //         //     path: "/reports/computer-user",
            //         //     icon: Monitor,
            //         // },
            //     ],
            // },
        ],
    },
    // {
    //     icon: Settings,
    //     label: "Configurations",
    //     onClick: () => {
    //         console.log("Configurations");
    //     },
    // },
];

const Sidebar = ({ isExpanded, setIsExpanded, isDesktop }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const { setUser, agency } = useContext(Context);
    const expiryDays = agency?.License_Validity
        ? getDateDifferenceInDays(agency.License_Validity, new Date())
        : null;
    const [openSubmenu, setOpenSubmenu] = useState(null);
    const [openSubGroup, setOpenSubGroup] = useState(null);
    const [hoveredItem, setHoveredItem] = useState(null);
    const [hoveredSubGroup, setHoveredSubGroup] = useState(null);

    const toggleSidebar = () => setIsExpanded(!isExpanded);

    const handleItemClick = (item) => {
        if (item.subItems || item.subGroups) {
            if (!isExpanded) setIsExpanded(true);
            setOpenSubmenu(openSubmenu === item.label ? null : item.label);
        } else if (item.path) {
            navigate(item.path);
            if (!isDesktop) setIsExpanded(false);
        } else if (item.onClick) {
            item.onClick();
        }
    };

    const handleSubGroupClick = (subGroup) => {
        setOpenSubGroup(
            openSubGroup === subGroup.label ? null : subGroup.label
        );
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
            animate={{
                width: isDesktop ? (isExpanded ? 260 : 70) : 260,
                x: isDesktop ? 0 : isExpanded ? 0 : -260,
            }}
            transition={
                isDesktop
                    ? { type: "spring", stiffness: 300, damping: 30 }
                    : { type: "tween", ease: "easeOut", duration: 0.3 }
            }
            className={`h-dvh border-sidebar-border flex flex-col transition-colors duration-300 z-50 ${
                isDesktop
                    ? "bg-sidebar/50 backdrop-blur-xl border-r relative"
                    : "fixed left-0 top-0 shadow-2xl bg-sidebar/95 backdrop-blur-2xl"
            }`}
        >
            {/* Logo Section */}
            <div className="h-20 flex items-center justify-between px-3 overflow-hidden">
                <div className="flex items-center">
                    <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-primary to-indigo-600 flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
                        <span className="text-primary-foreground font-black text-2xl">
                            S
                        </span>
                    </div>
                    <AnimatePresence>
                        {isExpanded && (
                            <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                className="ml-3 flex flex-col min-w-0"
                            >
                                <span className="font-bold text-lg whitespace-nowrap text-sidebar-foreground leading-tight">
                                    SRTEC PMS
                                </span>
                                {!isDesktop && agency?.Agency_Name && (
                                    <span
                                        className="text-xs font-semibold text-primary truncate max-w-35 leading-tight mt-0.5"
                                        title={agency.Agency_Name}
                                    >
                                        {agency.Agency_Name}
                                    </span>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Close Button on Mobile/Tablet */}
                {!isDesktop && (
                    <button
                        onClick={() => setIsExpanded(false)}
                        className="p-2 rounded-xl text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all duration-200 cursor-pointer flex items-center justify-center"
                        aria-label="Close Sidebar"
                    >
                        <X size={18} />
                    </button>
                )}
            </div>

            {/* Menu Items */}
            <nav
                className={`flex-1 px-2 py-4 space-y-2 custom-scrollbar ${isExpanded ? "overflow-y-auto overflow-x-hidden" : "overflow-visible"}`}
            >
                {menuItems.map((item) => {
                    // Check active state
                    let isActive = location.pathname === item.path;
                    if (item.subItems) {
                        isActive =
                            isActive || location.pathname.startsWith(item.path);
                    }
                    if (item.subGroups) {
                        isActive =
                            isActive ||
                            item.subGroups.some((sg) =>
                                sg.items
                                    ? sg.items.some(
                                          (si) => location.pathname === si.path
                                      )
                                    : location.pathname === sg.path
                            );
                    }

                    const isSubmenuOpen = openSubmenu === item.label;

                    return (
                        <div
                            key={item.label}
                            className="space-y-1 relative"
                            onMouseEnter={() =>
                                !isExpanded && setHoveredItem(item.label)
                            }
                            onMouseLeave={() =>
                                !isExpanded && setHoveredItem(null)
                            }
                        >
                            <button
                                onClick={() => handleItemClick(item)}
                                className={`w-full cursor-pointer flex items-center p-3.5 ps-4 rounded-md transition-all duration-300 group relative ${
                                    isActive &&
                                    !item.subItems &&
                                    !item.subGroups
                                        ? "bg-linear-to-r from-primary/15 to-indigo-500/10 text-primary shadow-sm"
                                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                                }`}
                            >
                                <item.icon
                                    size={22}
                                    className={`shrink-0 transition-colors ${
                                        isActive
                                            ? "text-primary"
                                            : "group-hover:text-primary/70"
                                    }`}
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
                                            {(item.subItems ||
                                                item.subGroups) && (
                                                <motion.div
                                                    animate={{
                                                        rotate: isSubmenuOpen
                                                            ? 180
                                                            : 0,
                                                    }}
                                                    transition={{
                                                        duration: 0.2,
                                                    }}
                                                >
                                                    <ChevronDown
                                                        size={16}
                                                        className="opacity-50"
                                                    />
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

                            {/* Floating Submenu for Collapsed Sidebar */}
                            <AnimatePresence>
                                {!isExpanded &&
                                    hoveredItem === item.label &&
                                    (item.subItems || item.subGroups) && (
                                        <motion.div
                                            initial={{ opacity: 0, x: 10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 10 }}
                                            className="absolute left-full top-0 ml-2 w-64 bg-sidebar/95 backdrop-blur-2xl border border-sidebar-border rounded-xl shadow-2xl p-2 z-50 pointer-events-auto"
                                        >
                                            <div className="px-3 py-2 border-b border-sidebar-border/50 mb-1">
                                                <span className="font-bold text-xs uppercase tracking-wider text-sidebar-foreground/40">
                                                    {item.label}
                                                </span>
                                            </div>
                                            <div className="space-y-0.5">
                                                {item.subItems &&
                                                    item.subItems.map(
                                                        (subItem) => (
                                                            <button
                                                                key={
                                                                    subItem.path
                                                                }
                                                                onClick={() =>
                                                                    navigate(
                                                                        subItem.path
                                                                    )
                                                                }
                                                                className="w-full cursor-pointer flex items-center p-2.5 rounded-lg text-sidebar-foreground/60 hover:text-primary hover:bg-primary/5 transition-all duration-200 group/item"
                                                            >
                                                                {subItem.icon && (
                                                                    <subItem.icon
                                                                        size={
                                                                            18
                                                                        }
                                                                        className="mr-3 opacity-70 group-hover/item:opacity-100"
                                                                    />
                                                                )}
                                                                <span className="text-sm font-medium">
                                                                    {
                                                                        subItem.label
                                                                    }
                                                                </span>
                                                            </button>
                                                        )
                                                    )}

                                                {item.subGroups &&
                                                    item.subGroups.map(
                                                        (subGroup) => {
                                                            if (
                                                                !subGroup.items
                                                            ) {
                                                                return (
                                                                    <button
                                                                        key={
                                                                            subGroup.path ||
                                                                            subGroup.label
                                                                        }
                                                                        onClick={() =>
                                                                            navigate(
                                                                                subGroup.path
                                                                            )
                                                                        }
                                                                        className="w-full cursor-pointer flex items-center p-2.5 rounded-lg text-sidebar-foreground/60 hover:text-primary hover:bg-primary/5 transition-all duration-200 group/group"
                                                                    >
                                                                        {subGroup.icon && (
                                                                            <subGroup.icon
                                                                                size={
                                                                                    18
                                                                                }
                                                                                className="mr-3 opacity-70 group-hover/group:opacity-100"
                                                                            />
                                                                        )}
                                                                        <span className="text-sm font-medium">
                                                                            {
                                                                                subGroup.label
                                                                            }
                                                                        </span>
                                                                    </button>
                                                                );
                                                            }
                                                            return (
                                                                <div
                                                                    key={
                                                                        subGroup.label
                                                                    }
                                                                    className="relative"
                                                                    onMouseEnter={() =>
                                                                        setHoveredSubGroup(
                                                                            subGroup.label
                                                                        )
                                                                    }
                                                                    onMouseLeave={() =>
                                                                        setHoveredSubGroup(
                                                                            null
                                                                        )
                                                                    }
                                                                >
                                                                    <div
                                                                        className={`flex items-center justify-between p-2.5 rounded-lg transition-all duration-200 cursor-pointer group/group ${
                                                                            hoveredSubGroup ===
                                                                            subGroup.label
                                                                                ? "bg-primary/10 text-primary"
                                                                                : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                                                                        }`}
                                                                    >
                                                                        <div className="flex items-center">
                                                                            {subGroup.icon && (
                                                                                <subGroup.icon
                                                                                    size={
                                                                                        18
                                                                                    }
                                                                                    className="mr-3 opacity-70 group-hover/group:opacity-100"
                                                                                />
                                                                            )}
                                                                            <span className="text-sm font-medium">
                                                                                {
                                                                                    subGroup.label
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <ChevronRight
                                                                            size={
                                                                                14
                                                                            }
                                                                            className="opacity-40"
                                                                        />
                                                                    </div>

                                                                    {/* Level 2 Popover (SubGroup Items) */}
                                                                    <AnimatePresence>
                                                                        {hoveredSubGroup ===
                                                                            subGroup.label && (
                                                                            <motion.div
                                                                                initial={{
                                                                                    opacity: 0,
                                                                                    x: -10,
                                                                                }}
                                                                                animate={{
                                                                                    opacity: 1,
                                                                                    x: 0,
                                                                                }}
                                                                                exit={{
                                                                                    opacity: 0,
                                                                                    x: -10,
                                                                                }}
                                                                                className="absolute left-full top-0 ml-1 w-64 bg-sidebar/95 backdrop-blur-2xl border border-sidebar-border rounded-xl shadow-2xl p-2 z-50"
                                                                            >
                                                                                <div className="px-3 py-1.5 border-b border-sidebar-border/50 mb-1">
                                                                                    <span className="font-bold text-[10px] uppercase tracking-widest text-sidebar-foreground/40">
                                                                                        {
                                                                                            subGroup.label
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                                <div className="space-y-0.5">
                                                                                    {subGroup.items.map(
                                                                                        (
                                                                                            si
                                                                                        ) => (
                                                                                            <button
                                                                                                key={
                                                                                                    si.path
                                                                                                }
                                                                                                onClick={() =>
                                                                                                    navigate(
                                                                                                        si.path
                                                                                                    )
                                                                                                }
                                                                                                className="w-full cursor-pointer flex items-center p-2 rounded-lg text-sidebar-foreground/60 hover:text-primary hover:bg-primary/5 transition-all duration-200 group/subitem"
                                                                                            >
                                                                                                {si.icon && (
                                                                                                    <si.icon
                                                                                                        size={
                                                                                                            14
                                                                                                        }
                                                                                                        className="mr-3 opacity-70 group-hover/subitem:opacity-100"
                                                                                                    />
                                                                                                )}
                                                                                                <span className="text-xs font-medium">
                                                                                                    {
                                                                                                        si.label
                                                                                                    }
                                                                                                </span>
                                                                                            </button>
                                                                                        )
                                                                                    )}
                                                                                </div>
                                                                            </motion.div>
                                                                        )}
                                                                    </AnimatePresence>
                                                                </div>
                                                            );
                                                        }
                                                    )}
                                            </div>
                                        </motion.div>
                                    )}
                            </AnimatePresence>

                            {/* Submenu/SubGroups Items (Expanded Sidebar) */}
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
                                                        location.pathname ===
                                                        subItem.path;
                                                    return (
                                                        <button
                                                            key={subItem.path}
                                                            onClick={() => {
                                                                navigate(
                                                                    subItem.path
                                                                );
                                                                if (!isDesktop)
                                                                    setIsExpanded(
                                                                        false
                                                                    );
                                                            }}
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
                                                item.subGroups.map(
                                                    (subGroup) => {
                                                        const isGroupOpen =
                                                            openSubGroup ===
                                                            subGroup.label;
                                                        const isGroupActive =
                                                            subGroup.items
                                                                ? subGroup.items.some(
                                                                      (si) =>
                                                                          location.pathname ===
                                                                          si.path
                                                                  )
                                                                : location.pathname ===
                                                                  subGroup.path;

                                                        if (!subGroup.items) {
                                                            return (
                                                                <button
                                                                    key={
                                                                        subGroup.path ||
                                                                        subGroup.label
                                                                    }
                                                                    onClick={() => {
                                                                        navigate(
                                                                            subGroup.path
                                                                        );
                                                                        if (
                                                                            !isDesktop
                                                                        )
                                                                            setIsExpanded(
                                                                                false
                                                                            );
                                                                    }}
                                                                    className={`w-full cursor-pointer flex items-center p-2.5 rounded-md transition-all duration-200 group ${
                                                                        isGroupActive
                                                                            ? "text-primary bg-primary/5"
                                                                            : "text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/30"
                                                                    }`}
                                                                >
                                                                    {subGroup.icon && (
                                                                        <subGroup.icon
                                                                            size={
                                                                                16
                                                                            }
                                                                            className={`mr-2 transition-colors ${
                                                                                isGroupActive
                                                                                    ? "text-primary"
                                                                                    : "opacity-70 group-hover:text-primary/50"
                                                                            }`}
                                                                        />
                                                                    )}
                                                                    <span className="text-sm font-medium">
                                                                        {
                                                                            subGroup.label
                                                                        }
                                                                    </span>
                                                                </button>
                                                            );
                                                        }

                                                        return (
                                                            <div
                                                                key={
                                                                    subGroup.label
                                                                }
                                                                className="space-y-1 mt-2"
                                                            >
                                                                <button
                                                                    onClick={() =>
                                                                        handleSubGroupClick(
                                                                            subGroup
                                                                        )
                                                                    }
                                                                    className={`w-full cursor-pointer flex items-center p-2.5 rounded-md transition-all duration-200 group ${
                                                                        isGroupActive ||
                                                                        isGroupOpen
                                                                            ? "text-sidebar-foreground font-semibold"
                                                                            : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                                                                    }`}
                                                                >
                                                                    {subGroup.icon && (
                                                                        <subGroup.icon
                                                                            size={
                                                                                16
                                                                            }
                                                                            className={`mr-2 ${isGroupActive ? "text-primary" : "opacity-70"}`}
                                                                        />
                                                                    )}
                                                                    <span className="text-sm flex-1 text-left">
                                                                        {
                                                                            subGroup.label
                                                                        }
                                                                    </span>
                                                                    <motion.div
                                                                        animate={{
                                                                            rotate: isGroupOpen
                                                                                ? 180
                                                                                : 0,
                                                                        }}
                                                                    >
                                                                        <ChevronDown
                                                                            size={
                                                                                14
                                                                            }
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
                                                                                    (
                                                                                        si
                                                                                    ) => {
                                                                                        const isItemActive =
                                                                                            location.pathname ===
                                                                                            si.path;
                                                                                        return (
                                                                                            <button
                                                                                                key={
                                                                                                    si.path
                                                                                                }
                                                                                                onClick={() => {
                                                                                                    navigate(
                                                                                                        si.path
                                                                                                    );
                                                                                                    if (
                                                                                                        !isDesktop
                                                                                                    )
                                                                                                        setIsExpanded(
                                                                                                            false
                                                                                                        );
                                                                                                }}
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
                                                    }
                                                )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    );
                })}
            </nav>

            {/* Bottom Section (User/Logout & Info) */}
            <div className="p-0 border-t border-sidebar-border flex flex-col">
                <Dialog>
                    <DialogTrigger asChild>
                        <button className="w-full cursor-pointer flex items-center p-3 text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-all duration-200 group relative">
                            <Info size={22} className="shrink-0" />
                            <AnimatePresence>
                                {isExpanded && (
                                    <motion.span
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        className="ml-4 font-medium whitespace-nowrap"
                                    >
                                        About
                                    </motion.span>
                                )}
                            </AnimatePresence>
                            {!isExpanded && (
                                <div className="absolute left-full ml-4 px-2 py-1 bg-primary text-primary-foreground text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 whitespace-nowrap z-50">
                                    About
                                </div>
                            )}
                        </button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md bg-card border-border text-foreground">
                        <DialogHeader>
                            <DialogTitle className="text-xl font-bold flex items-center gap-2">
                                <Info className="text-primary" size={20} />
                                About
                            </DialogTitle>
                            <DialogDescription className="text-muted-foreground">
                                SRTEC Parking Management System
                            </DialogDescription>
                        </DialogHeader>
                        <div className="flex flex-col items-center text-center p-4 space-y-4">
                            <div className="w-44 h-16 rounded-xl pointer-events-none bg-white dark:bg-card p-2.5 flex items-center justify-center shrink-0 border border-border/50">
                                {/* <span className="text-primary-foreground font-black text-3xl">S</span> */}
                                <img
                                    src={logo}
                                    alt="logo"
                                    className="max-h-full max-w-full object-contain"
                                />
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-foreground">
                                    SRTEC Automation
                                </h4>
                            </div>
                            <div className="w-full border-t border-border pt-4 text-left space-y-2.5">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">
                                        Software Version:
                                    </span>
                                    <span className="font-semibold text-foreground">
                                        v1.0.0
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">
                                        License Expiry:
                                    </span>
                                    <span className="font-semibold text-foreground">
                                        {expiryDays !== null
                                            ? `${expiryDays} ${expiryDays === 1 ? "day" : "days"} remaining`
                                            : "N/A"}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">
                                        Support Email:
                                    </span>
                                    <a
                                        href="mailto:info@srtec.co.in"
                                        className="text-primary hover:underline font-semibold"
                                    >
                                        info@srtec.co.in
                                    </a>
                                </div>
                                <div className="text-sm hidden">
                                    <span className="text-muted-foreground">
                                        Developed by:
                                    </span>
                                    <span className="font-semibold text-foreground">
                                        GBT Tech Solutions
                                    </span>
                                </div>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                <button
                    onClick={handleLogout}
                    className="w-full flex items-center rounded-none p-3 text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive transition-all duration-200 border-t border-sidebar-border"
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
            {isDesktop && (
                <button
                    onClick={toggleSidebar}
                    className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:scale-110 transition-transform z-30"
                >
                    {isExpanded ? (
                        <ChevronLeft size={14} />
                    ) : (
                        <ChevronRight size={14} />
                    )}
                </button>
            )}
        </motion.div>
    );
};

export default Sidebar;
