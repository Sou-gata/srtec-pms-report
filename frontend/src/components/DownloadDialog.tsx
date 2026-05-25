import React from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { FileText, FileSpreadsheet, Loader2 } from "lucide-react";

interface DownloadDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onDownloadPdf: () => void;
    onDownloadExcel: () => void;
    isPdfLoading?: boolean;
    isExcelLoading?: boolean;
}

const DownloadDialog: React.FC<DownloadDialogProps> = ({
    isOpen,
    onClose,
    onDownloadPdf,
    onDownloadExcel,
    isPdfLoading = false,
    isExcelLoading = false,
}) => {
    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md border border-border bg-background shadow-2xl rounded-xl overflow-hidden p-6 animate-in fade-in zoom-in-95 duration-200">
                <DialogHeader className="space-y-2">
                    <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <span>Download Report</span>
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground text-sm">
                        Please select your preferred file format for this report.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-4 mt-6">
                    {/* PDF Download Button */}
                    <button
                        onClick={onDownloadPdf}
                        disabled={isPdfLoading || isExcelLoading}
                        className="group relative flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 active:bg-red-500/15 text-red-600 hover:text-red-700 disabled:opacity-50 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-red-500/40"
                    >
                        {isPdfLoading ? (
                            <Loader2 className="h-10 w-10 animate-spin text-red-500" />
                        ) : (
                            <FileText className="h-10 w-10 text-red-500 transition-transform group-hover:scale-110 duration-300" />
                        )}
                        <span className="font-semibold text-sm">PDF Document</span>
                    </button>

                    {/* Excel Download Button */}
                    <button
                        onClick={onDownloadExcel}
                        disabled={isPdfLoading || isExcelLoading}
                        className="group relative flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 active:bg-emerald-500/15 text-emerald-600 hover:text-emerald-700 disabled:opacity-50 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                        {isExcelLoading ? (
                            <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
                        ) : (
                            <FileSpreadsheet className="h-10 w-10 text-emerald-500 transition-transform group-hover:scale-110 duration-300" />
                        )}
                        <span className="font-semibold text-sm">Excel Spreadsheet</span>
                    </button>
                </div>

                <div className="flex justify-end gap-3 mt-6 border-t pt-4">
                    <Button
                        variant="ghost"
                        onClick={onClose}
                        disabled={isPdfLoading || isExcelLoading}
                        className="text-muted-foreground hover:bg-accent px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                        Cancel
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default DownloadDialog;
