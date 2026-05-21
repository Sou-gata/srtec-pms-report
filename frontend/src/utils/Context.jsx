import { createContext, useState, useEffect } from "react";
import axios from "axios";
import apiService from "./apiService";

const Context = createContext();

const ContextProvider = ({ children }) => {
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [gates, setGates] = useState([]);
    const [computers, setComputers] = useState([]);
    const [users, setUsers] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [agency, setAgency] = useState({});
    const [rowsPerPageMap, setRowsPerPageMap] = useState(() => {
        const saved = localStorage.getItem("rowsPerPageMap");
        return saved ? JSON.parse(saved) : {};
    });
    const [machineID, setMachineID] = useState({
        uuid: null,
        isNetworkError: false,
    });
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem("darkMode");
        return saved ? JSON.parse(saved) : false;
    });

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
        localStorage.setItem("darkMode", JSON.stringify(darkMode));
    }, [darkMode]);

    const setRowsPerPage = (pageKey, value) => {
        const newMap = { ...rowsPerPageMap, [pageKey]: value };
        setRowsPerPageMap(newMap);
        localStorage.setItem("rowsPerPageMap", JSON.stringify(newMap));
    };
    const verifyUser = async () => {
        try {
            const res = await apiService.get("/users/verify");
            if (res.success) {
                const data = res.data;
                const vehicles = data.vehicles.sort(
                    (a, b) => a.Vehicle_Order_Index - b.Vehicle_Order_Index
                );
                setGates(data.gates);
                setComputers(data.computers);
                setUsers(data.users);
                setVehicles(vehicles);
                setAgency(data.agency);

                delete data.gates;
                delete data.computers;
                delete data.users;
                delete data.vehicles;
                delete data.agency;

                setUser(data);
            } else {
                setUser(null);
            }
        } catch (error) {
            console.error("Verification failed:", error);
            setUser(null);
        } finally {
            setLoading(false);
        }
    };
    const getMachineID = async () => {
        let mId = localStorage.getItem("machineID");
        if (mId) {
            setMachineID({
                uuid: mId,
                isNetworkError: false,
            });
        } else {
            try {
                const res = await axios.get("http://localhost:9876/api/uuid");
                const id = res.data?.uuid;
                if (id) {
                    localStorage.setItem("machineID", id);
                    setMachineID({
                        uuid: id,
                        isNetworkError: false,
                    });
                }
            } catch (error) {
                setMachineID({
                    uuid: null,
                    isNetworkError: true,
                });
            }
        }
    };

    useEffect(() => {
        verifyUser();
        getMachineID();
    }, []);

    const value = {
        loading,
        setLoading,
        user,
        setUser,
        gates,
        setGates,
        computers,
        setComputers,
        users,
        setUsers,
        vehicles,
        setVehicles,
        agency,
        setAgency,
        rowsPerPageMap,
        setRowsPerPage,
        machineID,
        setMachineID,
        getMachineID,
        darkMode,
        setDarkMode,
    };

    return <Context.Provider value={value}>{children}</Context.Provider>;
};

export default ContextProvider;

export { Context };
