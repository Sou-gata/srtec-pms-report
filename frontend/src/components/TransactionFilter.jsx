import { useContext, useState } from "react";
import { Timepicker } from "timepicker-ui-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./ui/select";
import { Input } from "./ui/input";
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
    showPaymentType = true,
    showTransactionTypeCheckboxes = true,
    showEntryCheckbox = true,
    showExitCheckbox = true,
    showOperator = true,
    showManualOpenCheckbox = true,
    isManualOpenPage = false,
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

    const handleInteractOutside = (event) => {
        const target = event.target;
        if (
            target instanceof Element &&
            (target.closest('[class*="tp-ui"]') ||
                target.closest('[class*="timepicker"]') ||
                target.closest(".timepicker-ui-modal") ||
                target.closest(".tp-ui-modal"))
        ) {
            event.preventDefault();
        }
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
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-transparent"
                >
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
                            {showTransactionTypeCheckboxes && (
                                <div className="flex w-full mb-4 justify-center gap-6">
                                    {showEntryCheckbox && (
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={value.entryChecked}
                                                onChange={(e) => {
                                                    const isChecked =
                                                        e.target.checked;
                                                    onChange({
                                                        ...value,
                                                        entryChecked: isChecked,
                                                        ...(isManualOpenPage && isChecked ? { exitChecked: false } : {}),
                                                        ...(isChecked &&
                                                        value.paymentType ===
                                                            "manual open"
                                                            ? {
                                                                  paymentType:
                                                                      "",
                                                              }
                                                            : {}),
                                                    });
                                                }}
                                                className="w-4 h-4 cursor-pointer accent-primary"
                                            />
                                            <span className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                                Entry
                                            </span>
                                        </label>
                                    )}
                                    {showExitCheckbox && (
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={value.exitChecked}
                                                onChange={(e) => {
                                                    const isChecked =
                                                        e.target.checked;
                                                    onChange({
                                                        ...value,
                                                        exitChecked: isChecked,
                                                        ...(isManualOpenPage && isChecked ? { entryChecked: false } : {}),
                                                        ...(isChecked &&
                                                        value.paymentType ===
                                                            "manual open"
                                                            ? {
                                                                  paymentType:
                                                                      "",
                                                              }
                                                            : {}),
                                                    });
                                                }}
                                                className="w-4 h-4 cursor-pointer accent-primary"
                                            />
                                            <span className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                                Exit
                                            </span>
                                        </label>
                                    )}
                                </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 w-full mb-3 px-2">
                                {(showEntryGate || showExitGate) && (
                                    <div className="flex-1 flex flex-col gap-3">
                                        {showEntryGate && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                    Entry Gate
                                                </label>
                                                <Select
                                                    value={value.entryGate}
                                                    onValueChange={(val) =>
                                                        handleInputChange(
                                                            "entryGate",
                                                            val
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                        <SelectValue placeholder="Select Entry Gate" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-sm p-1">
                                                        {gates?.map((gate) => (
                                                            <SelectItem
                                                                className="rounded-sm"
                                                                key={
                                                                    gate.Gate_ID
                                                                }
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
                                                        handleInputChange(
                                                            "exitGate",
                                                            val
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                        <SelectValue placeholder="Select Exit Gate" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-sm p-1">
                                                        {gates?.map((gate) => (
                                                            <SelectItem
                                                                className="rounded-sm"
                                                                key={
                                                                    gate.Gate_ID
                                                                }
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
                                <div className="flex-1 flex flex-col gap-3">
                                    {showVehicleType && (
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                Vehicle type
                                            </label>
                                            <Select
                                                value={value.vehicleType}
                                                onValueChange={(val) =>
                                                    handleInputChange(
                                                        "vehicleType",
                                                        val
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                    <SelectValue placeholder="Select Vehicle Type" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-sm p-1">
                                                    {vehicles?.map(
                                                        (vehicle) => (
                                                            <SelectItem
                                                                className="rounded-sm"
                                                                key={
                                                                    vehicle.Vehicle_ID
                                                                }
                                                                value={vehicle.Vehicle_ID.toString()}
                                                            >
                                                                {
                                                                    vehicle.Vehicle_Type
                                                                }
                                                            </SelectItem>
                                                        )
                                                    )}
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
                                                    handleInputChange(
                                                        "gate",
                                                        val
                                                    )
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
                                                    handleInputChange(
                                                        "computer",
                                                        val
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                    <SelectValue placeholder="Select Computer" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-sm p-1">
                                                    {computers?.map((comp) => (
                                                        <SelectItem
                                                            className="rounded-sm"
                                                            key={
                                                                comp.Computer_ID
                                                            }
                                                            value={comp.Computer_ID.toString()}
                                                        >
                                                            {comp.Computer_Code}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}

                                    {showOperator && (
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                Operator
                                            </label>
                                            <Select
                                                value={value.operator}
                                                onValueChange={(val) =>
                                                    handleInputChange(
                                                        "operator",
                                                        val
                                                    )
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
                                    )}
                                </div>
                                {(showVehicleNo || showTicketNo) && (
                                    <div className="flex-1 flex flex-col gap-3">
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
                                {showPaymentType && (
                                    <div className="flex-1 flex flex-col gap-3">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                Transaction type
                                            </label>
                                            <Select
                                                value={
                                                    value.paymentType ===
                                                    "manual open"
                                                        ? ""
                                                        : value.paymentType
                                                }
                                                disabled={
                                                    value.paymentType ===
                                                    "manual open"
                                                }
                                                onValueChange={(val) =>
                                                    handleInputChange(
                                                        "paymentType",
                                                        val
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="h-9 bg-background rounded-sm w-full max-w-full">
                                                    <SelectValue placeholder="Select Type" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-sm p-1">
                                                    <SelectItem
                                                        className="rounded-sm"
                                                        value="cash"
                                                    >
                                                        Cash
                                                    </SelectItem>
                                                    <SelectItem
                                                        className="rounded-sm"
                                                        value="online"
                                                    >
                                                        Online
                                                    </SelectItem>
                                                    <SelectItem
                                                        className="rounded-sm"
                                                        value="exempted"
                                                    >
                                                        Exempted
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        {showManualOpenCheckbox && (
                                            <label className="flex items-center gap-2 cursor-pointer mt-1">
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        value.paymentType ===
                                                        "manual open"
                                                    }
                                                    onChange={(e) => {
                                                        const isChecked =
                                                            e.target.checked;
                                                        if (isChecked) {
                                                            onChange({
                                                                ...value,
                                                                entryChecked: false,
                                                                exitChecked: false,
                                                                paymentType:
                                                                    "manual open",
                                                            });
                                                        } else {
                                                            onChange({
                                                                ...value,
                                                                entryChecked: true,
                                                                exitChecked: true,
                                                                paymentType: "",
                                                            });
                                                        }
                                                    }}
                                                    className="w-4 h-4 cursor-pointer accent-primary"
                                                />
                                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider select-none ml-1">
                                                    Manual Open
                                                </span>
                                            </label>
                                        )}
                                    </div>
                                )}
                                {(value.entryChecked ||
                                    value.paymentType === "manual open") && (
                                    <div className="flex-1 flex flex-col gap-3">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                {showTransactionTypeCheckboxes
                                                    ? "Entry From"
                                                    : "From"}
                                            </label>
                                            <Popover modal={false}>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        className="h-9 w-full justify-start text-left font-normal rounded-sm bg-background border-input px-2"
                                                    >
                                                        <CalendarIcon className="mr-2 h-4 w-4 opacity-50 shrink-0" />
                                                        {value.entryFromDate ? (
                                                            <span className="text-[11px] truncate">
                                                                {format(
                                                                    value.entryFromDate,
                                                                    "dd/MM/yyyy HH:mm"
                                                                )}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] truncate">
                                                                Pick a date
                                                            </span>
                                                        )}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent
                                                    className="w-auto p-0"
                                                    align="start"
                                                    onInteractOutside={
                                                        handleInteractOutside
                                                    }
                                                >
                                                    <Calendar
                                                        mode="single"
                                                        captionLayout="dropdown"
                                                        selected={
                                                            value.entryFromDate
                                                        }
                                                        onSelect={(date) => {
                                                            if (date)
                                                                handleDateChange(
                                                                    "entryFromDate",
                                                                    date
                                                                );
                                                        }}
                                                        startMonth={startMonth}
                                                        endMonth={endMonth}
                                                    />
                                                    <div className="p-3 border-t">
                                                        <Timepicker
                                                            onConfirm={(data) =>
                                                                handleTimeChange(
                                                                    "entryFromDate",
                                                                    data
                                                                )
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
                                                                value.entryFromDate
                                                                    ? format(
                                                                          value.entryFromDate,
                                                                          "hh:mm a"
                                                                      )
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
                                                {showTransactionTypeCheckboxes
                                                    ? "Entry To"
                                                    : "To"}
                                            </label>
                                            <Popover modal={false}>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        className="h-9 w-full justify-start text-left font-normal rounded-sm bg-background border-input px-2"
                                                    >
                                                        <CalendarIcon className="mr-2 h-4 w-4 opacity-50 shrink-0" />
                                                        {value.entryToDate ? (
                                                            <span className="text-[11px] truncate">
                                                                {format(
                                                                    value.entryToDate,
                                                                    "dd/MM/yyyy HH:mm"
                                                                )}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] truncate">
                                                                Pick a date
                                                            </span>
                                                        )}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent
                                                    className="w-auto p-0"
                                                    align="start"
                                                    onInteractOutside={
                                                        handleInteractOutside
                                                    }
                                                >
                                                    <Calendar
                                                        mode="single"
                                                        captionLayout="dropdown"
                                                        selected={
                                                            value.entryToDate
                                                        }
                                                        onSelect={(date) => {
                                                            if (date)
                                                                handleDateChange(
                                                                    "entryToDate",
                                                                    date
                                                                );
                                                        }}
                                                        startMonth={startMonth}
                                                        endMonth={endMonth}
                                                    />
                                                    <div className="p-3 border-t flex gap-2">
                                                        <Timepicker
                                                            onConfirm={(data) =>
                                                                handleTimeChange(
                                                                    "entryToDate",
                                                                    data
                                                                )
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
                                                                value.entryToDate
                                                                    ? format(
                                                                          value.entryToDate,
                                                                          "hh:mm a"
                                                                      )
                                                                    : ""
                                                            }
                                                            readOnly
                                                            children={undefined}
                                                        />
                                                        <Button
                                                            size="sm"
                                                            className="h-8 px-3 text-[10px] uppercase font-bold"
                                                            onClick={() =>
                                                                handleInputChange(
                                                                    "entryToDate",
                                                                    new Date()
                                                                )
                                                            }
                                                        >
                                                            Now
                                                        </Button>
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                    </div>
                                )}

                                {showExitCheckbox && value.exitChecked && (
                                    <div className="flex-1 flex flex-col gap-3">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground ml-1">
                                                Exit From
                                            </label>
                                            <Popover modal={false}>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        className="h-9 w-full justify-start text-left font-normal rounded-sm bg-background border-input px-2"
                                                    >
                                                        <CalendarIcon className="mr-2 h-4 w-4 opacity-50 shrink-0" />
                                                        {value.exitFromDate ? (
                                                            <span className="text-[11px] truncate">
                                                                {format(
                                                                    value.exitFromDate,
                                                                    "dd/MM/yyyy HH:mm"
                                                                )}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] truncate">
                                                                Pick a date
                                                            </span>
                                                        )}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent
                                                    className="w-auto p-0"
                                                    align="start"
                                                    onInteractOutside={
                                                        handleInteractOutside
                                                    }
                                                >
                                                    <Calendar
                                                        mode="single"
                                                        captionLayout="dropdown"
                                                        selected={
                                                            value.exitFromDate
                                                        }
                                                        onSelect={(date) => {
                                                            if (date)
                                                                handleDateChange(
                                                                    "exitFromDate",
                                                                    date
                                                                );
                                                        }}
                                                        startMonth={startMonth}
                                                        endMonth={endMonth}
                                                    />
                                                    <div className="p-3 border-t">
                                                        <Timepicker
                                                            onConfirm={(data) =>
                                                                handleTimeChange(
                                                                    "exitFromDate",
                                                                    data
                                                                )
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
                                                                value.exitFromDate
                                                                    ? format(
                                                                          value.exitFromDate,
                                                                          "hh:mm a"
                                                                      )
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
                                                Exit To
                                            </label>
                                            <Popover modal={false}>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        className="h-9 w-full justify-start text-left font-normal rounded-sm bg-background border-input px-2"
                                                    >
                                                        <CalendarIcon className="mr-2 h-4 w-4 opacity-50 shrink-0" />
                                                        {value.exitToDate ? (
                                                            <span className="text-[11px] truncate">
                                                                {format(
                                                                    value.exitToDate,
                                                                    "dd/MM/yyyy HH:mm"
                                                                )}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] truncate">
                                                                Pick a date
                                                            </span>
                                                        )}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent
                                                    className="w-auto p-0"
                                                    align="start"
                                                    onInteractOutside={
                                                        handleInteractOutside
                                                    }
                                                >
                                                    <Calendar
                                                        mode="single"
                                                        captionLayout="dropdown"
                                                        selected={
                                                            value.exitToDate
                                                        }
                                                        onSelect={(date) => {
                                                            if (date)
                                                                handleDateChange(
                                                                    "exitToDate",
                                                                    date
                                                                );
                                                        }}
                                                        startMonth={startMonth}
                                                        endMonth={endMonth}
                                                    />
                                                    <div className="p-3 border-t flex gap-2">
                                                        <Timepicker
                                                            onConfirm={(data) =>
                                                                handleTimeChange(
                                                                    "exitToDate",
                                                                    data
                                                                )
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
                                                                value.exitToDate
                                                                    ? format(
                                                                          value.exitToDate,
                                                                          "hh:mm a"
                                                                      )
                                                                    : ""
                                                            }
                                                            readOnly
                                                            children={undefined}
                                                        />
                                                        <Button
                                                            size="sm"
                                                            className="h-8 px-3 text-[10px] uppercase font-bold"
                                                            onClick={() =>
                                                                handleInputChange(
                                                                    "exitToDate",
                                                                    new Date()
                                                                )
                                                            }
                                                        >
                                                            Now
                                                        </Button>
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                    </div>
                                )}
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
