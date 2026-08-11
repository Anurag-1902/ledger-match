"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Upload,
  CheckCircle,
  ArrowLeftRight,
  History,
  ScrollText,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileUploadArea } from "@/components/reconciliation/file-upload-area";
import { ColumnMappingModal } from "@/components/reconciliation/column-mapping-modal";
import { ResultsDashboard } from "@/components/reconciliation/results-dashboard";
import { AuditTrail } from "@/components/reconciliation/audit-trail";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export default function AppPage() {
  const { session, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthLoading && !session) {
      router.push("/sign-in");
    }
  }, [isAuthLoading, session, router]);

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Skeleton className="h-4 w-32" />
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return <DashboardContent />;
}

type NavKey = "reconcile" | "history" | "audit";
type Step = "upload" | "mapping" | "results";

function DashboardContent() {
  const [step, setStep] = useState<Step>("upload");
  const [ledgerFile, setLedgerFile] = useState<{ name: string; data: string } | null>(null);
  const [bankFile, setBankFile] = useState<{ name: string; data: string } | null>(null);
  const [parsedData, setParsedData] = useState<{
    ledger: { headers: string[]; preview: Record<string, unknown>[]; totalRows: number };
    bank: { headers: string[]; preview: Record<string, unknown>[]; totalRows: number };
    suggestedMappings: { ledgerColumn: string; bankColumn: string; confidence: number }[];
  } | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavKey>("reconcile");

  const parseFiles = trpc.reconciliation.parseFiles.useMutation({
    onSuccess: (data) => {
      setParsedData(data);
      setStep("mapping");
      toast.success("Files parsed. Review the column mappings.");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const runReconciliation = trpc.reconciliation.runReconciliation.useMutation({
    onSuccess: (data) => {
      setRunId(data.runId);
      setStep("results");
      toast.success("Reconciliation completed.");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleFilesUploaded = (
    ledger: { name: string; data: string },
    bank: { name: string; data: string }
  ) => {
    setLedgerFile(ledger);
    setBankFile(bank);
    parseFiles.mutate({ ledgerFile: ledger, bankFile: bank });
  };

  const handleMappingConfirm = (mappings: { ledgerColumn: string; bankColumn: string }[]) => {
    if (!ledgerFile || !bankFile) return;
    runReconciliation.mutate({ ledgerFile, bankFile, mappings });
  };

  const handleReset = () => {
    setStep("upload");
    setLedgerFile(null);
    setBankFile(null);
    setParsedData(null);
    setRunId(null);
  };

  const nav: { key: NavKey; label: string; icon: typeof FileText }[] = [
    { key: "reconcile", label: "Reconcile", icon: ArrowLeftRight },
    { key: "history", label: "History", icon: History },
    { key: "audit", label: "Audit Trail", icon: ScrollText },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:gap-12">
        {/* Sidebar */}
        <aside className="md:w-56 md:shrink-0">
          <div className="mb-7">
            <h1 className="display text-3xl">Reconcile</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Ledger against bank statement
            </p>
          </div>
          <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
            {nav.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                  "transition-colors duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  activeTab === key
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                aria-current={activeTab === key ? "page" : undefined}
              >
                <Icon className="size-4" />
                {label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <div className="min-w-0 flex-1">
          {activeTab === "reconcile" && (
            <div className="space-y-7">
              <Stepper current={step} />

              {step === "upload" && (
                <Card className="rounded-2xl">
                  <CardHeader>
                    <CardTitle className="display flex items-center gap-2.5 text-2xl">
                      <Upload className="size-5 text-primary" strokeWidth={1.75} />
                      Upload files
                    </CardTitle>
                    <CardDescription>
                      Provide your internal ledger export and bank statement to begin.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <FileUploadArea
                      onFilesUploaded={handleFilesUploaded}
                      isLoading={parseFiles.isPending}
                    />
                  </CardContent>
                </Card>
              )}

              {step === "mapping" && parsedData && (
                <ColumnMappingModal
                  ledgerHeaders={parsedData.ledger.headers}
                  bankHeaders={parsedData.bank.headers}
                  suggestedMappings={parsedData.suggestedMappings}
                  ledgerPreview={parsedData.ledger.preview}
                  bankPreview={parsedData.bank.preview}
                  onConfirm={handleMappingConfirm}
                  onCancel={handleReset}
                  isLoading={runReconciliation.isPending}
                />
              )}

              {step === "results" && runId && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle className="size-5 text-state-matched" />
                      <h2 className="display text-2xl">Reconciliation complete</h2>
                    </div>
                    <Button
                      variant="outline"
                      className="cursor-pointer rounded-full px-5"
                      onClick={handleReset}
                    >
                      New reconciliation
                    </Button>
                  </div>
                  <ResultsDashboard runId={runId} />
                </div>
              )}
            </div>
          )}

          {activeTab === "history" && <HistoryView />}
          {activeTab === "audit" && <AuditTrail />}
        </div>
      </div>
    </div>
  );
}

function Stepper({ current }: { current: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "upload", label: "Upload" },
    { key: "mapping", label: "Map Columns" },
    { key: "results", label: "Results" },
  ];
  const order: Step[] = ["upload", "mapping", "results"];
  const currentIdx = order.indexOf(current);

  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm">
      {steps.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        return (
          <li key={s.key} className="flex items-center gap-2">
            <span
              className={cn(
                "tabular flex size-6 items-center justify-center rounded-full border font-mono text-xs",
                "transition-colors duration-300",
                done && "border-primary bg-primary text-primary-foreground",
                active && "border-primary text-primary",
                !done && !active && "border-border text-muted-foreground"
              )}
            >
              {done ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span
              className={cn(
                "font-medium transition-colors duration-300",
                active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <span className="mx-1 h-px w-8 bg-border" aria-hidden />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function HistoryView() {
  const query = trpc.reconciliation.listRuns.useQuery();
  const runs = query.data as Array<{
    id: string;
    ledgerFile: string;
    bankFile: string;
    createdAt: Date;
    totalLedger: number;
    totalBank: number;
    matchedCount: number;
    unmatchedLedgerCount: number;
    unmatchedBankCount: number;
    user: { name: string };
  }> | undefined;
  const isLoading = query.isLoading;

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!runs || runs.length === 0) {
    return (
      <Empty className="rounded-2xl border border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText />
          </EmptyMedia>
          <EmptyTitle>No reconciliation runs yet</EmptyTitle>
          <EmptyDescription>
            Start a new reconciliation to see your history here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="divide-y divide-border">
        {runs.map((run) => (
          <div
            key={run.id}
            className="flex flex-col gap-3 px-5 py-4 transition-colors duration-200 hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium">
                  {run.ledgerFile} + {run.bankFile}
                </span>
              </div>
              <p className="tabular font-mono text-xs text-muted-foreground">
                {new Date(run.createdAt).toLocaleDateString()} · {run.user.name}
              </p>
            </div>
            <div className="flex gap-6 text-sm">
              <Figure label="Total" value={run.totalLedger + run.totalBank} tone="muted" />
              <Figure label="Matched" value={run.matchedCount} tone="matched" />
              <Figure
                label="Unmatched"
                value={run.unmatchedLedgerCount + run.unmatchedBankCount}
                tone="unmatched"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Figure({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "muted" | "matched" | "unmatched";
}) {
  const toneClass = {
    muted: "text-foreground",
    matched: "text-state-matched",
    unmatched: "text-state-unmatched",
  }[tone];

  return (
    <div className="text-center">
      <p className={cn("tabular font-mono font-medium", toneClass)}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
