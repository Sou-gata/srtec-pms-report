import { useState, useContext, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
    User,
    Lock,
    ArrowRight,
    Loader2,
    Info,
    Sun,
    Moon,
    Calendar,
    Eye,
    EyeOff,
} from "lucide-react";
import { FaRegCopy } from "react-icons/fa";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "../components/ui/dialog";
import { useNavigate } from "react-router";
import { Context } from "../utils/Context";
import toast from "../utils/toaster";
import apiService from "../utils/apiService";
import {
    bufferToBase64Image,
    getDateDifferenceInDays,
} from "../utils/helperFunctions";
import { Toaster } from "react-hot-toast";
import logo from "../assets/logo_2.png";

const REDIRECT_DELAY_MS = 3000;

const Login = () => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isExpDialogOpen, setIsExpDialogOpen] = useState(false);
    const [expiryDays, setExpiryDays] = useState(null);
    const justLoggedIn = useRef(false);
    const navigate = useNavigate();
    const {
        user,
        setUser,
        setGates,
        setUsers,
        setVehicles,
        setAgency,
        loading,
        machineID,
        getMachineID,
        darkMode,
        setDarkMode,
    } = useContext(Context);

    useEffect(() => {
        if (!loading && user && !justLoggedIn.current) {
            navigate("/dashboard", { replace: true });
        }
    }, [user, loading, navigate]);

    useEffect(() => {
        let timer;
        if (isExpDialogOpen) {
            timer = setTimeout(() => {
                setIsExpDialogOpen(false);
                navigate("/dashboard", { replace: true });
            }, REDIRECT_DELAY_MS);
        }
        return () => {
            if (timer) clearTimeout(timer);
        };
    }, [isExpDialogOpen, navigate]);

    useEffect(() => {
        if (!machineID.uuid) {
            getMachineID();
        }
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-background">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!username) {
            toast("error", "Please fill the Username");
            return;
        }
        if (!password) {
            toast("error", "Please fill the Password");
            return;
        }
        // if (!machineID.uuid) {
        //     toast("error", "Please install SRTEC PMS Agent");
        //     return;
        // }
        try {
            setIsSubmitting(true);
            const res = await apiService.post("/users/login", {
                username,
                password,
                machineID: machineID.uuid,
            });
            if (res.success) {
                const data = res.data;
                if (res.data.User_Image?.data) {
                    res.data.User_Image = bufferToBase64Image(
                        res.data.User_Image.data
                    );
                }
                const vehicles = data.vehicles.sort(
                    (a, b) => a.Vehicle_Order_Index - b.Vehicle_Order_Index
                );
                setGates(data.gates);
                setUsers(data.users);
                setVehicles(vehicles);
                setAgency(data.agency);

                const token = data.token;
                const agency = data.agency;
                delete data.token;
                delete data.gates;
                delete data.users;
                delete data.vehicles;
                delete data.agency;

                localStorage.setItem("user", JSON.stringify(data));
                localStorage.setItem("token", token);
                justLoggedIn.current = true;
                setUser(data);
                showExpDialog(agency);
            } else {
                toast("error", res.message);
            }
        } catch (error) {
            if (error.response?.data) {
                toast("error", error.response.data.message || "Login failed");
            } else {
                toast("error", "Login failed");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    function showExpDialog(agency) {
        if (!agency || !agency.License_Validity) {
            navigate("/dashboard", { replace: true });
            return;
        }
        const days = getDateDifferenceInDays(
            agency.License_Validity,
            new Date()
        );
        setExpiryDays(days);
        setIsExpDialogOpen(true);
    }

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-background relative overflow-hidden">
            {/* Animated Background Orbs */}
            <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/20 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-indigo-500/20 rounded-full blur-[120px] animate-pulse delay-700"></div>
            <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-500/15 rounded-full blur-[100px] animate-bounce duration-[10s]"></div>
            <div className="absolute bottom-[10%] left-[20%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-[120px] animate-pulse delay-1000"></div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="w-full max-w-md px-4 z-10"
            >
                <div className="bg-card/40 backdrop-blur-2xl border border-white/20 shadow-[0_32px_64px_-15px_rgba(0,0,0,0.2)] rounded-[2.5rem] p-8 md:p-12 relative overflow-hidden group">
                    {/* Inner Glass Glow */}
                    <div className="absolute inset-0 bg-linear-to-br from-white/10 to-transparent opacity-50 pointer-events-none"></div>
                    <div className="text-center mb-10 relative z-10">
                        <motion.div
                            initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
                            animate={{ scale: 1, opacity: 1, rotate: 0 }}
                            transition={{
                                delay: 0.2,
                                type: "spring",
                                stiffness: 200,
                            }}
                            className="w-36 p-2 flex items-center justify-center mx-auto mb-6 scale-100 group-hover:scale-105 transition-transform duration-500"
                        >
                            <img src={logo} alt="Logo" />
                        </motion.div>
                        {/* <h1 className="text-4xl font-black tracking-tight mb-3 bg-clip-text text-transparent bg-linear-to-r from-primary to-indigo-600">
                            SRTEC PMS
                        </h1> */}
                        <p className="text-muted-foreground font-bold">
                            Parking Management System
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label
                                className="text-sm font-medium ml-1"
                                htmlFor="username"
                            >
                                Username <span className="text-red-500">*</span>
                            </label>
                            <div className="relative group">
                                <User
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors"
                                    size={18}
                                />
                                <input
                                    id="username"
                                    type="text"
                                    value={username}
                                    onChange={(e) =>
                                        setUsername(e.target.value)
                                    }
                                    placeholder="admin_srtec"
                                    className="w-full pl-10 pr-4 py-3 bg-secondary/30 border border-border rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center ml-1">
                                <label
                                    className="text-sm font-medium"
                                    htmlFor="password"
                                >
                                    Password{" "}
                                    <span className="text-red-500">*</span>
                                </label>
                            </div>
                            <div className="relative group">
                                <Lock
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors"
                                    size={18}
                                />
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    placeholder="••••••••"
                                    className="w-full pl-10 pr-10 py-3 bg-secondary/30 border border-border rounded-xl outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none transition-colors cursor-pointer"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-linear-to-r from-primary to-indigo-600 text-primary-foreground py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 hover:shadow-primary/40 active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed group relative overflow-hidden z-10"
                        >
                            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            {isSubmitting ? (
                                <Loader2 className="animate-spin" size={20} />
                            ) : (
                                <>
                                    Sign In
                                    <ArrowRight
                                        size={18}
                                        className="group-hover:translate-x-1 transition-transform"
                                    />
                                </>
                            )}
                        </button>
                    </form>
                </div>

                <p className="text-center text-xs text-muted-foreground mt-8 opacity-50">
                    &copy; 2026 SRTEC Parking Management System. All rights
                    reserved.
                </p>
            </motion.div>
            <Toaster position="top-right" />

            <div className="absolute top-6 right-6 flex items-center gap-3 z-50">
                <button
                    type="button"
                    onClick={() => setDarkMode(!darkMode)}
                    className="p-3 rounded-full bg-card/40 backdrop-blur-md border border-white/20 shadow-lg hover:bg-card/60 hover:text-primary transition-all text-muted-foreground cursor-pointer group flex items-center justify-center"
                    aria-label="Toggle Theme"
                >
                    {darkMode ? (
                        <Sun size={24} className="text-yellow-500" />
                    ) : (
                        <Moon size={24} className="text-indigo-600" />
                    )}
                </button>

                <Dialog>
                    <DialogTrigger asChild className="hidden">
                        <button className="p-3 rounded-full bg-card/40 backdrop-blur-md border border-white/20 shadow-lg hover:bg-card/60 transition-all text-muted-foreground hover:text-primary group">
                            <Info
                                size={24}
                                className="group-hover:scale-110 transition-transform"
                            />
                        </button>
                    </DialogTrigger>
                    <DialogContent
                        unbounded={true}
                        className="w-full max-w-[calc(100%-2rem)] sm:max-w-125"
                    >
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-black bg-clip-text text-transparent bg-linear-to-r from-primary to-indigo-600">
                                SRTEC PMS
                            </DialogTitle>
                            <DialogDescription className="sr-only">
                                Information about the SRTEC Parking Management
                                System.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-6 py-4">
                            {machineID.uuid && (
                                <div className="p-4 rounded-2xl bg-secondary/30 border border-border">
                                    <p className="text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                                        Machine ID
                                    </p>
                                    <div className="flex items-center gap-3">
                                        <p className="font-bold text-primary">
                                            {machineID.uuid}
                                        </p>
                                        <FaRegCopy
                                            className="text-gray-500 hover:cursor-pointer"
                                            onClick={() => {
                                                toast(
                                                    "success",
                                                    "Machine ID copied to clipboard"
                                                );
                                                navigator.clipboard.writeText(
                                                    machineID.uuid
                                                );
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                            {machineID.isNetworkError && (
                                <div className="p-4 rounded-2xl bg-secondary/30 border border-border">
                                    <div className="flex flex-col justify-center gap-3">
                                        <p className="font-bold text-primary">
                                            Can't connect with the SRTEC PMS
                                            Agent!
                                            <br />
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Please make sure the SRTEC PMS Agent
                                            is installed and running.
                                            <br /> If not installed download
                                            from{" "}
                                            <span
                                                onClick={async () => {
                                                    try {
                                                        await apiService.downloadFile(
                                                            "/assets/download-exe"
                                                        );
                                                    } catch (error) {
                                                        toast(
                                                            "error",
                                                            error.message
                                                        );
                                                    }
                                                }}
                                                className="text-primary hover:cursor-pointer hover:underline"
                                            >
                                                here
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            <Dialog open={isExpDialogOpen} onOpenChange={setIsExpDialogOpen}>
                <DialogContent
                    showCloseButton={false}
                    onPointerDownOutside={(e) => e.preventDefault()}
                    className="w-full max-w-[calc(100%-2rem)] sm:max-w-100 border border-white/20 bg-card/75 backdrop-blur-2xl rounded-[2.5rem] p-8 text-center"
                >
                    <DialogHeader className="items-center flex flex-col">
                        <motion.div
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{
                                type: "spring",
                                stiffness: 200,
                                damping: 15,
                            }}
                            className="w-16 h-16 bg-linear-to-br from-primary/20 to-indigo-600/20 rounded-2xl flex items-center justify-center mb-4 shadow-inner border border-primary/20"
                        >
                            <Calendar
                                className="text-primary animate-pulse"
                                size={32}
                            />
                        </motion.div>
                        <DialogTitle className="text-2xl font-bold bg-clip-text text-transparent bg-linear-to-r from-primary to-indigo-600">
                            Software Validity
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            Remaining time for software expiry.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 my-2">
                        <p className="text-muted-foreground font-medium text-sm">
                            Your software license is valid for another
                        </p>
                        <div className="py-2 px-6 rounded-xl bg-primary/10 border border-primary/10 inline-block">
                            <span className="text-3xl font-black text-primary">
                                {expiryDays}
                            </span>
                            <span className="text-sm font-bold text-muted-foreground ml-1.5">
                                {expiryDays === 1 ? "day" : "days"}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground opacity-75">
                            Redirecting to dashboard...
                        </p>
                    </div>
                    {/* Expiry Countdown Loader Bar */}
                    <div className="w-full h-1 bg-secondary rounded-full overflow-hidden mt-4">
                        <motion.div
                            initial={{ width: "100%" }}
                            animate={{ width: "0%" }}
                            transition={{
                                duration: REDIRECT_DELAY_MS / 1000,
                                ease: "linear",
                            }}
                            className="h-full bg-linear-to-r from-primary to-indigo-600"
                        />
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default Login;
