"use client";

import { useState } from "react";
import { CheckCircle, AlertTriangle, Search, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ResultsDashboardProps {
  runId: string;
}

type TransactionItem = {
  id: string;
  sourceType: string;
  matchStatus: string;
  rawData: Record<string, unknown>;
  matchConfidence: { toString: () => string } | null;
  matchReason: string | null;
  reviewedBy: string | null;
};

type RunData = {
  totalLedger: number;
  totalBank: number;
  transactions: TransactionItem[];
};

export function ResultsDashboard({ runId }: ResultsDashboardProps) {
  const query = trpc.reconciliation.getRun.useQuery({ runId });
  const utils = trpc.useUtils();
  const updateStatus = trpc.reconciliation.updateTransactionStatus.useMutation({
    onSuccess: () => {
      toast.success("Status updated successfully");
      utils.reconciliation.getRun.invalidate({ runId });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const run = query.data as RunData | undefined;
  const isLoading = query.isLoading;

  if (isLoading || !run) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-4 w-1/3 bg-muted rounded" />
            <div className="h-4 w-1/2 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const matched = run.transactions.filter((t: TransactionItem) => t.matchStatus === "MATCHED");
  const unmatchedLedger = run.transactions.filter((t: TransactionItem) => t.matchStatus === "UNMATCHED_LEDGER");
  const unmatchedBank = run.transactions.filter((t: TransactionItem) => t.matchStatus === "UNMATCHED_BANK");
  const verified = run.transactions.filter((t: TransactionItem) => t.matchStatus === "MANUALLY_VERIFIED");
  const needsReview = run.transactions.filter((t: TransactionItem) => t.matchStatus === "NEEDS_REVIEW");

  const stats = {
    total: run.totalLedger + run.totalBank,
    matched: matched.length,
    unmatchedLedger: unmatchedLedger.length,
    unmatchedBank: unmatchedBank.length,
    verified: verified.length,
    needsReview: needsReview.length,
  };

  const allTransactions = run.transactions;

  const filteredTransactions = allTransactions.filter((t: TransactionItem) => {
    const matchesSearch = searchTerm
      ? JSON.stringify(t.rawData).toLowerCase().includes(searchTerm.toLowerCase())
      : true;
    const matchesStatus =
      filterStatus === "all" ? true : t.matchStatus === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleUpdateStatus = (transactionId: string, status: "MANUALLY_VERIFIED" | "NEEDS_REVIEW") => {
    updateStatus.mutate({
      reconciliationRunId: runId,
      transactionId,
      status,
    });
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Total" value={stats.total} color="default" />
        <StatCard title="Matched" value={stats.matched} color="green" />
        <StatCard title="Unmatched Ledger" value={stats.unmatchedLedger} color="red" />
        <StatCard title="Unmatched Bank" value={stats.unmatchedBank} color="red" />
        <StatCard title="Verified" value={stats.verified} color="blue" />
        <StatCard title="Needs Review" value={stats.needsReview} color="orange" />
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterStatus} onValueChange={(v) => v && setFilterStatus(v)}>
          <SelectTrigger className="w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="MATCHED">Matched</SelectItem>
            <SelectItem value="UNMATCHED_LEDGER">Unmatched Ledger</SelectItem>
            <SelectItem value="UNMATCHED_BANK">Unmatched Bank</SelectItem>
            <SelectItem value="MANUALLY_VERIFIED">Verified</SelectItem>
            <SelectItem value="NEEDS_REVIEW">Needs Review</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results Tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">
            All ({allTransactions.length})
          </TabsTrigger>
          <TabsTrigger value="matched">
            <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
            Matched ({matched.length})
          </TabsTrigger>
          <TabsTrigger value="unmatched">
            <AlertTriangle className="h-3 w-3 mr-1 text-red-500" />
            Unmatched ({unmatchedLedger.length + unmatchedBank.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <TransactionTable
            transactions={filteredTransactions}
            onUpdateStatus={handleUpdateStatus}
            isUpdating={updateStatus.isPending}
          />
        </TabsContent>

        <TabsContent value="matched" className="mt-4">
          <TransactionTable
            transactions={matched}
            onUpdateStatus={handleUpdateStatus}
            isUpdating={updateStatus.isPending}
          />
        </TabsContent>

        <TabsContent value="unmatched" className="mt-4">
          <TransactionTable
            transactions={[...unmatchedLedger, ...unmatchedBank]}
            onUpdateStatus={handleUpdateStatus}
            isUpdating={updateStatus.isPending}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: "default" | "green" | "red" | "blue" | "orange";
}) {
  const colorClasses = {
    default: "bg-muted",
    green: "bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400",
    red: "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400",
    orange: "bg-orange-50 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400",
  };

  return (
    <Card className={cn(colorClasses[color])}>
      <CardContent className="p-4">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs font-medium opacity-80">{title}</p>
      </CardContent>
    </Card>
  );
}

interface TransactionTableProps {
  transactions: TransactionItem[];
  onUpdateStatus: (id: string, status: "MANUALLY_VERIFIED" | "NEEDS_REVIEW") => void;
  isUpdating: boolean;
}

function TransactionTable({ transactions, onUpdateStatus, isUpdating }: TransactionTableProps) {
  if (transactions.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          No transactions found
        </CardContent>
      </Card>
    );
  }

  const firstRow = transactions[0].rawData;
  const columns = Object.keys(firstRow).slice(0, 5);

  return (
    <Card>
      <CardContent className="p-0">
        <ScrollArea className="h-[500px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                {columns.map((col) => (
                  <TableHead key={col}>{col}</TableHead>
                ))}
                <TableHead>Confidence</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((txn) => {
                const row = txn.rawData;
                return (
                  <TableRow key={txn.id}>
                    <TableCell>
                      <StatusBadge status={txn.matchStatus} />
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {txn.sourceType}
                    </TableCell>
                    {columns.map((col) => (
                      <TableCell key={col} className="text-sm">
                        {String(row[col] ?? "")}
                      </TableCell>
                    ))}
                    <TableCell className="text-sm">
                      {txn.matchConfidence
                        ? `${(parseFloat(txn.matchConfidence.toString()) * 100).toFixed(0)}%`
                        : "-"}
                    </TableCell>
                    <TableCell>
                      {txn.matchStatus !== "MATCHED" && (
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => onUpdateStatus(txn.id, "MANUALLY_VERIFIED")}
                          >
                            Verify
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => onUpdateStatus(txn.id, "NEEDS_REVIEW")}
                          >
                            Flag
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, { class: string; label: string }> = {
    MATCHED: { class: "bg-green-100 text-green-800 hover:bg-green-100", label: "Matched" },
    UNMATCHED_LEDGER: {
      class: "bg-red-100 text-red-800 hover:bg-red-100",
      label: "Unmatched Ledger",
    },
    UNMATCHED_BANK: {
      class: "bg-red-100 text-red-800 hover:bg-red-100",
      label: "Unmatched Bank",
    },
    MANUALLY_VERIFIED: {
      class: "bg-blue-100 text-blue-800 hover:bg-blue-100",
      label: "Verified",
    },
    NEEDS_REVIEW: {
      class: "bg-orange-100 text-orange-800 hover:bg-orange-100",
      label: "Needs Review",
    },
  };

  const config = variants[status] || { class: "", label: status };

  return <Badge className={config.class}>{config.label}</Badge>;
}
