import { useContext, useState } from "react";
import { Timepicker } from "timepicker-ui-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Input } from "./ui/input";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Button } from "./ui/button";
import { CalendarIcon, ChevronDown, ChevronUp, Filter } from "lucide-react";
import { format } from "date-fns";
import { Context } from "../utils/Context";
import { motion, AnimatePresence } from "framer-motion";

const TransactionFilter = ({
    value,
    onChange,
    onClickFilter,
    onReset,
    showEntryGate = true,
    showExitGate = true,
    showGate = false,
    showComputer = false,
    showVehicleType = true,
    showVehicleNo = true,
    showTicketNo = true,
}) => {
    const { users, vehicles, gates, computers } = useContext(Context);
    const [isOpen, setIsOpen] = useState(true);
    const startMonth = new Date(2020, 0);
    const endMonth = new Date();

    const handleInputChange = (field, fieldValue) => {
        onChange({ ...value, [field]: fieldValue });
    };

    const handleDateChange = (field, date) => {
        const newDate = new Date(date);
        const currentDate = value[field] || new Date();
        newDate.setHours(currentDate.getHours());
        newDate.setMinutes(currentDate.getMinutes());
        handleInputChange(field, newDate);
    };

    const handleTimeChange = (field, timeData) => {
        const { hour, minutes, ampm } = timeData;
        let h = parseInt(hour);
        if (ampm === "PM" && h < 12) h += 12;
        if (ampm === "AM" && h === 12) h = 0;

        const newDate = new Date(value[field] || new Date());
        newDate.setHours(h);
        newDate.setMinutes(parseInt(minutes));
        handleInputChange(field, newDate);
    };

    return (
        <div className="w-full border rounded-md bg-card overflow-hidden shadow-sm">
            <div
                className="flex justify-between items-center px-4 py-1.5 border-b bg-muted/30 cursor-pointer select-none hover:bg-muted/50 transition-colors"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Search Filters
                    </span>
                </div>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-transparent">
                    {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                </Button>
            </div>
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                    >
                        <div className="p-2 flex flex-col items-center">
                            <div className="flex gap-1 w-full mb-3 justify-center">
                                {(showEntryGate || showExitGate) && (
                                    <div className="w-1/5 flex flex-col gap-3">
                                        {showEntryGate && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                    Entry Gate
                                                </label>
                                                <Select
                                                    value={value.entryGate}
                                                    onValueChange={(val) =>
                                                        handleInputChange("entryGate", val)
                                                    }
                                                >
                                                    <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                        <SelectValue placeholder="Select Entry Gate" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-sm p-1">
                                                        {gates?.map((gate) => (
                                                            <SelectItem
                                                                className="rounded-sm"
                                                                key={gate.Gate_ID}
                                                                value={gate.Gate_ID.toString()}
                                                            >
                                                                {gate.Gate_Name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}

                                        {showExitGate && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                    Exit Gate
                                                </label>
                                                <Select
                                                    value={value.exitGate}
                                                    onValueChange={(val) =>
                                                        handleInputChange("exitGate", val)
                                                    }
                                                >
                                                    <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                        <SelectValue placeholder="Select Exit Gate" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-sm p-1">
                                                        {gates?.map((gate) => (
                                                            <SelectItem
                                                                className="rounded-sm"
                                                                key={gate.Gate_ID}
                                                                value={gate.Gate_ID.toString()}
                                                            >
                                                                {gate.Gate_Name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div className="w-1/5 flex flex-col gap-3">
                                    {showVehicleType && (
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                Vehicle type
                                            </label>
                                            <Select
                                                value={value.vehicleType}
                                                onValueChange={(val) =>
                                                    handleInputChange("vehicleType", val)
                                                }
                                            >
                                                <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                    <SelectValue placeholder="Select Vehicle Type" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-sm p-1">
                                                    {vehicles?.map((vehicle) => (
                                                        <SelectItem
                                                            className="rounded-sm"
                                                            key={vehicle.Vehicle_ID}
                                                            value={vehicle.Vehicle_ID.toString()}
                                                        >
                                                            {vehicle.Vehicle_Type}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}

                                    {showGate && (
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                Gate
                                            </label>
                                            <Select
                                                value={value.gate}
                                                onValueChange={(val) =>
                                                    handleInputChange("gate", val)
                                                }
                                            >
                                                <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                    <SelectValue placeholder="Select Gate" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-sm p-1">
                                                    {gates?.map((gate) => (
                                                        <SelectItem
                                                            className="rounded-sm"
                                                            key={gate.Gate_ID}
                                                            value={gate.Gate_ID.toString()}
                                                        >
                                                            {gate.Gate_Name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}

                                    {showComputer && (
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                Computer
                                            </label>
                                            <Select
                                                value={value.computer}
                                                onValueChange={(val) =>
                                                    handleInputChange("computer", val)
                                                }
                                            >
                                                <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                    <SelectValue placeholder="Select Computer" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-sm p-1">
                                                    {computers?.map((comp) => (
                                                        <SelectItem
                                                            className="rounded-sm"
                                                            key={comp.Computer_ID}
                                                            value={comp.Computer_ID.toString()}
                                                        >
                                                            {comp.Computer_Code}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}

                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                            Operator
                                        </label>
                                        <Select
                                            value={value.operator}
                                            onValueChange={(val) =>
                                                handleInputChange("operator", val)
                                            }
                                        >
                                            <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                <SelectValue placeholder="Select Operator" />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-sm p-1">
                                                {users?.map((user) => (
                                                    <SelectItem
                                                        className="rounded-sm"
                                                        key={user.User_ID}
                                                        value={user.User_ID.toString()}
                                                    >
                                                        {user.User_Name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                {(showVehicleNo || showTicketNo) && (
                                    <div className="w-1/5 flex flex-col gap-3">
                                        {showVehicleNo && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                    Vehicle no
                                                </label>
                                                <Input
                                                    className="bg-background rounded-sm"
                                                    placeholder="Enter Vehicle No"
                                                    value={value.vehicleNo}
                                                    onChange={(e) =>
                                                        handleInputChange(
                                                            "vehicleNo",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        )}
                                        {showTicketNo && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                    Ticket no
                                                </label>
                                                <Input
                                                    className="bg-background rounded-sm"
                                                    placeholder="Enter Ticket No"
                                                    value={value.ticketNo}
                                                    onChange={(e) =>
                                                        handleInputChange(
                                                            "ticketNo",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="w-1/5 flex flex-col gap-3">
                                    <div className="flex flex-col gap-2">
                                        <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                            Transaction type
                                        </label>
                                        <RadioGroup
                                            value={value.transactionType}
                                            onValueChange={(val) =>
                                                handleInputChange("transactionType", val)
                                            }
                                            className="flex flex-col gap-2 ml-1"
                                        >
                                            <div className="flex items-center gap-2">
                                                <RadioGroupItem
                                                    value="entry-only"
                                                    id="entry-only"
                                                />
                                                <label
                                                    htmlFor="entry-only"
                                                    className="text-xs font-medium cursor-pointer"
                                                >
                                                    Entry only
                                                </label>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <RadioGroupItem value="exit-only" id="exit-only" />
                                                <label
                                                    htmlFor="exit-only"
                                                    className="text-xs font-medium cursor-pointer"
                                                >
                                                    Exit only
                                                </label>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <RadioGroupItem
                                                    value="entry-exit"
                                                    id="entry-exit"
                                                />
                                                <label
                                                    htmlFor="entry-exit"
                                                    className="text-xs font-medium cursor-pointer"
                                                >
                                                    Entry and Exit
                                                </label>
                                            </div>
                                        </RadioGroup>
                                    </div>
                                </div>

                                <div className="w-1/5 flex flex-col gap-3">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                            From
                                        </label>
                                        <Popover modal={false}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    className="h-9 w-full justify-start text-left font-normal rounded-sm bg-background border-input"
                                                >
                                                    <CalendarIcon className="mr-2 h-4 w-4 opacity-50" />
                                                    {value.fromDate ? (
                                                        format(value.fromDate, "dd/MM/yyyy HH:mm")
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent
                                                className="w-auto p-0"
                                                align="start"
                                                onInteractOutside={(e) => {
                                                    const target = e.target;
                                                    if (
                                                        target instanceof Element &&
                                                        (target.closest(".tp-ui-modal") ||
                                                            target.closest(".tp-ui-wrapper"))
                                                    ) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                                onFocusOutside={(e) => {
                                                    const target = e.target;
                                                    if (
                                                        target instanceof Element &&
                                                        (target.closest(".tp-ui-modal") ||
                                                            target.closest(".tp-ui-wrapper"))
                                                    ) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                            >
                                                <Calendar
                                                    mode="single"
                                                    captionLayout="dropdown"
                                                    selected={value.fromDate}
                                                    onSelect={(date) => {
                                                        if (date)
                                                            handleDateChange("fromDate", date);
                                                    }}
                                                    startMonth={startMonth}
                                                    endMonth={endMonth}
                                                />
                                                <div className="p-3 border-t">
                                                    <Timepicker
                                                        onConfirm={(data) =>
                                                            handleTimeChange("fromDate", data)
                                                        }
                                                        options={{
                                                            clock: {
                                                                type: "12h",
                                                            },
                                                            ui: {
                                                                enableSwitchIcon: true,
                                                            },
                                                        }}
                                                        className="flex h-8 w-full rounded-sm border border-input bg-background px-3 py-1 text-xs shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        value={
                                                            value.fromDate
                                                                ? format(value.fromDate, "hh:mm a")
                                                                : ""
                                                        }
                                                        readOnly
                                                        children={undefined}
                                                    />
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                            To
                                        </label>
                                        <Popover modal={false}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    className="h-9 w-full justify-start text-left font-normal rounded-sm bg-background border-input"
                                                >
                                                    <CalendarIcon className="mr-2 h-4 w-4 opacity-50" />
                                                    {value.toDate ? (
                                                        format(value.toDate, "dd/MM/yyyy HH:mm")
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent
                                                className="w-auto p-0"
                                                align="start"
                                                onInteractOutside={(e) => {
                                                    const target = e.target;
                                                    if (
                                                        target instanceof Element &&
                                                        (target.closest(".tp-ui-modal") ||
                                                            target.closest(".tp-ui-wrapper"))
                                                    ) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                                onFocusOutside={(e) => {
                                                    const target = e.target;
                                                    if (
                                                        target instanceof Element &&
                                                        (target.closest(".tp-ui-modal") ||
                                                            target.closest(".tp-ui-wrapper"))
                                                    ) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                            >
                                                <Calendar
                                                    mode="single"
                                                    captionLayout="dropdown"
                                                    selected={value.toDate}
                                                    onSelect={(date) => {
                                                        if (date) handleDateChange("toDate", date);
                                                    }}
                                                    startMonth={startMonth}
                                                    endMonth={endMonth}
                                                />
                                                <div className="p-3 border-t flex gap-2">
                                                    <Timepicker
                                                        onConfirm={(data) =>
                                                            handleTimeChange("toDate", data)
                                                        }
                                                        options={{
                                                            clock: {
                                                                type: "12h",
                                                            },
                                                            ui: {
                                                                enableSwitchIcon: true,
                                                            },
                                                        }}
                                                        className="max-w-32 h-8 rounded-sm border border-input bg-background px-3 py-1 text-xs shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        value={
                                                            value.toDate
                                                                ? format(value.toDate, "hh:mm a")
                                                                : ""
                                                        }
                                                        readOnly
                                                        children={undefined}
                                                    />
                                                    <Button
                                                        size="sm"
                                                        className="h-8 px-3 text-[10px] uppercase font-bold"
                                                        onClick={() =>
                                                            handleInputChange("toDate", new Date())
                                                        }
                                                    >
                                                        Now
                                                    </Button>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button onClick={onClickFilter}>Filter</Button>
                                <Button variant="outline" onClick={onReset}>
                                    Reset
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TransactionFilter;
