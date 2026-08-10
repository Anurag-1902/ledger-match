"use client";

import { useCallback, useState } from "react";
import { Upload, FileSpreadsheet, X, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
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
        toast.error("Unsupported file type. Please upload a CSV or XLSX file.");
      }
    },
    []
  );

  const handleFileSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "ledger" | "bank"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isValidFile(file)) {
      if (type === "ledger") setLedgerFile(file);
      else setBankFile(file);
    } else {
      toast.error("Unsupported file type. Please upload a CSV or XLSX file.");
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
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4 md:gap-2">
        <Dropzone
          file={ledgerFile}
          label="Internal Ledger"
          hint="Your accounting system export"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, "ledger")}
          onSelect={(e) => handleFileSelect(e, "ledger")}
          onRemove={() => setLedgerFile(null)}
        />

        <div
          className="hidden md:flex h-9 w-9 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"
          aria-hidden
        >
          <ArrowLeftRight className="h-4 w-4" />
        </div>

        <Dropzone
          file={bankFile}
          label="Bank Statement"
          hint="Export from your bank portal"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, "bank")}
          onSelect={(e) => handleFileSelect(e, "bank")}
          onRemove={() => setBankFile(null)}
        />
      </div>

      {ledgerFile && bankFile && (
        <div className="flex justify-end">
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full md:w-auto cursor-pointer"
            size="lg"
          >
            {isLoading ? "Parsing files…" : "Upload & parse files"}
          </Button>
        </div>
      )}
    </div>
  );
}

interface DropzoneProps {
  file: File | null;
  label: string;
  hint: string;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}

function Dropzone({
  file,
  label,
  hint,
  onDragOver,
  onDrop,
  onSelect,
  onRemove,
}: DropzoneProps) {
  return (
    <div
      className={cn(
        "relative rounded-lg border border-dashed p-8 transition-colors",
        file
          ? "border-state-matched bg-state-matched-bg/40"
          : "border-border hover:border-primary/60"
      )}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <input
        type="file"
        accept=".csv,.xlsx,.xls"
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        onChange={onSelect}
        aria-label={`Upload ${label}`}
      />
      <div className="space-y-3 text-center">
        {file ? (
          <>
            <FileSpreadsheet className="mx-auto h-10 w-10 text-state-matched" />
            <div>
              <p className="truncate font-medium text-foreground">{file.name}</p>
              <p className="mt-0.5 font-mono tabular text-xs text-muted-foreground">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="relative z-10 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
            >
              <X className="mr-1 h-4 w-4" />
              Remove
            </Button>
          </>
        ) : (
          <>
            <Upload className="mx-auto h-10 w-10 text-muted-foreground" />
            <div>
              <p className="font-medium text-foreground">{label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Drag & drop or click to select CSV / XLSX
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
