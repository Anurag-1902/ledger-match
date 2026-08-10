"use client";

import { useCallback, useState } from "react";
import { Upload, FileSpreadsheet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileUploadAreaProps {
  onFilesUploaded: (
    ledgerFile: { name: string; data: string },
    bankFile: { name: string; data: string }
  ) => void;
  isLoading: boolean;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function FileUploadArea({ onFilesUploaded, isLoading }: FileUploadAreaProps) {
  const [ledgerFile, setLedgerFile] = useState<File | null>(null);
  const [bankFile, setBankFile] = useState<File | null>(null);

  const isValidFile = (file: File) => {
    return file.name.endsWith(".csv") || file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent, type: "ledger" | "bank") => {
      e.preventDefault();
      e.stopPropagation();

      const files = Array.from(e.dataTransfer.files);
      const file = files.find(isValidFile);

      if (file) {
        if (type === "ledger") setLedgerFile(file);
        else setBankFile(file);
      } else {
        alert("Please upload a CSV or XLSX file.");
      }
    },
    []
  );

  const handleFileSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "ledger" | "bank"
  ) => {
    const file = e.target.files?.[0];
    if (file && isValidFile(file)) {
      if (type === "ledger") setLedgerFile(file);
      else setBankFile(file);
    }
  };

  const handleSubmit = async () => {
    if (!ledgerFile || !bankFile) return;

    const [ledgerData, bankData] = await Promise.all([
      readFileAsBase64(ledgerFile),
      readFileAsBase64(bankFile),
    ]);

    onFilesUploaded(
      { name: ledgerFile.name, data: ledgerData },
      { name: bankFile.name, data: bankData }
    );
  };

  const canSubmit = ledgerFile && bankFile && !isLoading;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Ledger Upload */}
        <div
          className={cn(
            "relative border-2 border-dashed rounded-lg p-8 transition-colors",
            ledgerFile
              ? "border-green-500 bg-green-50/50 dark:bg-green-950/20"
              : "border-muted-foreground/25 hover:border-primary/50"
          )}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, "ledger")}
        >
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={(e) => handleFileSelect(e, "ledger")}
          />
          <div className="text-center space-y-3">
            {ledgerFile ? (
              <>
                <FileSpreadsheet className="h-10 w-10 text-green-500 mx-auto" />
                <div>
                  <p className="font-medium text-green-700">{ledgerFile.name}</p>
                  <p className="text-sm text-green-600">
                    {(ledgerFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="relative z-10"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLedgerFile(null);
                  }}
                >
                  <X className="h-4 w-4 mr-1" />
                  Remove
                </Button>
              </>
            ) : (
              <>
                <Upload className="h-10 w-10 text-muted-foreground mx-auto" />
                <div>
                  <p className="font-medium">Internal Ledger Export</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Drag and drop or click to select CSV/XLSX
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bank Statement Upload */}
        <div
          className={cn(
            "relative border-2 border-dashed rounded-lg p-8 transition-colors",
            bankFile
              ? "border-green-500 bg-green-50/50 dark:bg-green-950/20"
              : "border-muted-foreground/25 hover:border-primary/50"
          )}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, "bank")}
        >
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={(e) => handleFileSelect(e, "bank")}
          />
          <div className="text-center space-y-3">
            {bankFile ? (
              <>
                <FileSpreadsheet className="h-10 w-10 text-green-500 mx-auto" />
                <div>
                  <p className="font-medium text-green-700">{bankFile.name}</p>
                  <p className="text-sm text-green-600">
                    {(bankFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="relative z-10"
                  onClick={(e) => {
                    e.stopPropagation();
                    setBankFile(null);
                  }}
                >
                  <X className="h-4 w-4 mr-1" />
                  Remove
                </Button>
              </>
            ) : (
              <>
                <Upload className="h-10 w-10 text-muted-foreground mx-auto" />
                <div>
                  <p className="font-medium">Bank Statement Export</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Drag and drop or click to select CSV/XLSX
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {ledgerFile && bankFile && (
        <div className="flex justify-end">
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full md:w-auto"
            size="lg"
          >
            {isLoading ? "Parsing files..." : "Upload & Parse Files"}
          </Button>
        </div>
      )}
    </div>
  );
}
