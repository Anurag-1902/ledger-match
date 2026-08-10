"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Upload, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileUploadArea } from "@/components/reconciliation/file-upload-area";
import { ColumnMappingModal } from "@/components/reconciliation/column-mapping-modal";
import { ResultsDashboard } from "@/components/reconciliation/results-dashboard";
import { AuditTrail } from "@/components/reconciliation/audit-trail";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";

export default function Home() {
  const { session, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthLoading && !session) {
      router.push("/sign-in");
    }
  }, [isAuthLoading, session, router]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse h-4 w-32 bg-muted rounded" />
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return <DashboardContent />;
}

function DashboardContent() {
  const [step, setStep] = useState<"upload" | "mapping" | "results">("upload");
  const [ledgerFile, setLedgerFile] = useState<{ name: string; data: string } | null>(null);
  const [bankFile, setBankFile] = useState<{ name: string; data: string } | null>(null);
  const [parsedData, setParsedData] = useState<{
    ledger: { headers: string[]; preview: Record<string, unknown>[]; totalRows: number };
    bank: { headers: string[]; preview: Record<string, unknown>[]; totalRows: number };
    suggestedMappings: { ledgerColumn: string; bankColumn: string; confidence: number }[];
  } | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("reconcile");

  const parseFiles = trpc.reconciliation.parseFiles.useMutation({
    onSuccess: (data) => {
      setParsedData(data);
      setStep("mapping");
      toast.success("Files parsed successfully. Please review the column mappings.");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const runReconciliation = trpc.reconciliation.runReconciliation.useMutation({
    onSuccess: (data) => {
      setRunId(data.runId);
      setStep("results");
      toast.success("Reconciliation completed successfully!");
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
    runReconciliation.mutate({
      ledgerFile,
      bankFile,
      mappings,
    });
  };

  const handleReset = () => {
    setStep("upload");
    setLedgerFile(null);
    setBankFile(null);
    setParsedData(null);
    setRunId(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">LedgerMatch</h1>
          <p className="text-muted-foreground mt-1">
            Intelligent financial reconciliation platform
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="reconcile">Reconcile</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          </TabsList>

          <TabsContent value="reconcile" className="space-y-6">
            {step === "upload" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-5 w-5" />
                    Upload Files
                  </CardTitle>
                  <CardDescription>
                    Upload your internal ledger export and bank statement to begin reconciliation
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
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <h2 className="text-xl font-semibold">Reconciliation Complete</h2>
                  </div>
                  <Button variant="outline" onClick={handleReset}>
                    New Reconciliation
                  </Button>
                </div>
                <ResultsDashboard runId={runId} />
              </div>
            )}
          </TabsContent>

          <TabsContent value="history">
            <HistoryView />
          </TabsContent>

          <TabsContent value="audit">
            <AuditTrail />
          </TabsContent>
        </Tabs>
      </div>
    </div>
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
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-pulse h-4 w-32 bg-muted rounded mx-auto" />
        </CardContent>
      </Card>
    );
  }

  if (!runs || runs.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium">No reconciliation runs yet</h3>
          <p className="text-muted-foreground mt-1">
            Start a new reconciliation to see your history here
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {runs.map((run) => (
        <Card key={run.id}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">
                    {run.ledgerFile} + {run.bankFile}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(run.createdAt).toLocaleDateString()} by {run.user.name}
                </p>
              </div>
              <div className="flex gap-4 text-sm">
                <div className="text-center">
                  <p className="font-medium">{run.totalLedger + run.totalBank}</p>
                  <p className="text-muted-foreground">Total</p>
                </div>
                <div className="text-center">
                  <p className="font-medium text-green-600">{run.matchedCount}</p>
                  <p className="text-muted-foreground">Matched</p>
                </div>
                <div className="text-center">
                  <p className="font-medium text-red-600">
                    {run.unmatchedLedgerCount + run.unmatchedBankCount}
                  </p>
                  <p className="text-muted-foreground">Unmatched</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
