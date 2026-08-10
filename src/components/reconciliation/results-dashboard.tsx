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
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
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
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-10 w-full max-w-sm rounded-md" />
        <Skeleton className="h-[500px] w-full rounded-lg" />
      </div>
    );
  }

  const matched = run.transactions.filter((t) => t.matchStatus === "MATCHED");
  const unmatchedLedger = run.transactions.filter((t) => t.matchStatus === "UNMATCHED_LEDGER");
  const unmatchedBank = run.transactions.filter((t) => t.matchStatus === "UNMATCHED_BANK");
  const verified = run.transactions.filter((t) => t.matchStatus === "MANUALLY_VERIFIED");
  const needsReview = run.transactions.filter((t) => t.matchStatus === "NEEDS_REVIEW");

  const stats = {
    total: run.totalLedger + run.totalBank,
    matched: matched.length,
    unmatchedLedger: unmatchedLedger.length,
    unmatchedBank: unmatchedBank.length,
    verified: verified.length,
    needsReview: needsReview.length,
  };

  const allTransactions = run.transactions;

  const filteredTransactions = allTransactions.filter((t) => {
    const matchesSearch = searchTerm
      ? JSON.stringify(t.rawData).toLowerCase().includes(searchTerm.toLowerCase())
      : true;
    const matchesStatus =
      filterStatus === "all" ? true : t.matchStatus === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleUpdateStatus = (
    transactionId: string,
    status: "MANUALLY_VERIFIED" | "NEEDS_REVIEW"
  ) => {
    updateStatus.mutate({
      reconciliationRunId: runId,
      transactionId,
      status,
    });
  };

  return (
    <div className="space-y-6">
      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatTile title="Total" value={stats.total} tone="neutral" />
        <StatTile title="Matched" value={stats.matched} tone="matched" />
        <StatTile title="Unmatched Ledger" value={stats.unmatchedLedger} tone="unmatched" />
        <StatTile title="Unmatched Bank" value={stats.unmatchedBank} tone="unmatched" />
        <StatTile title="Verified" value={stats.verified} tone="verified" />
        <StatTile title="Needs Review" value={stats.needsReview} tone="review" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search transactions…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterStatus} onValueChange={(v) => v && setFilterStatus(v)}>
          <SelectTrigger className="w-[200px] cursor-pointer">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="MATCHED">Matched</SelectItem>
            <SelectItem value="UNMATCHED_LEDGER">Unmatched Ledger</SelectItem>
            <SelectItem value="UNMATCHED_BANK">Unmatched Bank</SelectItem>
            <SelectItem value="MANUALLY_VERIFIED">Verified</SelectItem>
            <SelectItem value="NEEDS_REVIEW">Needs Review</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Result tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all" className="cursor-pointer">
            All ({allTransactions.length})
          </TabsTrigger>
          <TabsTrigger value="matched" className="cursor-pointer">
            <CheckCircle className="mr-1 h-3 w-3 text-state-matched" />
            Matched ({matched.length})
          </TabsTrigger>
          <TabsTrigger value="unmatched" className="cursor-pointer">
            <AlertTriangle className="mr-1 h-3 w-3 text-state-unmatched" />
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

type Tone = "neutral" | "matched" | "unmatched" | "verified" | "review";

function StatTile({ title, value, tone }: { title: string; value: number; tone: Tone }) {
  const toneClasses: Record<Tone, string> = {
    neutral: "bg-card text-card-foreground",
    matched: "bg-state-matched-bg/50 text-state-matched",
    unmatched: "bg-state-unmatched-bg/50 text-state-unmatched",
    verified: "bg-state-verified-bg/50 text-state-verified",
    review: "bg-state-review-bg/50 text-state-review",
  };

  return (
    <div className={cn("rounded-lg border border-border p-4", toneClasses[tone])}>
      <p className="font-mono tabular text-2xl font-semibold leading-none">{value}</p>
      <p className="mt-1.5 text-xs font-medium opacity-90">{title}</p>
    </div>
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
      <Empty className="rounded-lg border border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Search />
          </EmptyMedia>
          <EmptyTitle>No transactions found</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }

  const firstRow = transactions[0].rawData;
  const columns = Object.keys(firstRow).slice(0, 5);

  // Column names commonly holding numeric/currency data get tabular figures.
  const isNumericCol = (col: string) =>
    /amount|amt|balance|debit|credit|value|total|qty|quantity|price/i.test(col);

  return (
    <Card>
      <CardContent className="p-0">
        {/* data-lenis-prevent keeps this scroller at native 1:1 tracking */}
        <ScrollArea className="h-[500px]" data-lenis-prevent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                {columns.map((col) => (
                  <TableHead
                    key={col}
                    className={cn(isNumericCol(col) && "text-right")}
                  >
                    {col}
                  </TableHead>
                ))}
                <TableHead className="text-right">Confidence</TableHead>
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
                      <TableCell
                        key={col}
                        className={cn(
                          "text-sm",
                          isNumericCol(col) && "text-right font-mono tabular"
                        )}
                      >
                        {String(row[col] ?? "")}
                      </TableCell>
                    ))}
                    <TableCell className="text-right font-mono tabular text-sm">
                      {txn.matchConfidence
                        ? `${(parseFloat(txn.matchConfidence.toString()) * 100).toFixed(0)}%`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {txn.matchStatus !== "MATCHED" && (
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer"
                            disabled={isUpdating}
                            onClick={() => onUpdateStatus(txn.id, "MANUALLY_VERIFIED")}
                          >
                            Verify
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="cursor-pointer"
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
    MATCHED: {
      class: "bg-state-matched-bg text-state-matched border-transparent",
      label: "Matched",
    },
    UNMATCHED_LEDGER: {
      class: "bg-state-unmatched-bg text-state-unmatched border-transparent",
      label: "Unmatched Ledger",
    },
    UNMATCHED_BANK: {
      class: "bg-state-unmatched-bg text-state-unmatched border-transparent",
      label: "Unmatched Bank",
    },
    MANUALLY_VERIFIED: {
      class: "bg-state-verified-bg text-state-verified border-transparent",
      label: "Verified",
    },
    NEEDS_REVIEW: {
      class: "bg-state-review-bg text-state-review border-transparent",
      label: "Needs Review",
    },
  };

  const config = variants[status] || { class: "", label: status };

  return (
    <Badge variant="outline" className={config.class}>
      {config.label}
    </Badge>
  );
}
