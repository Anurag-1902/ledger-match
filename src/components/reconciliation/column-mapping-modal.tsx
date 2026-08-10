"use client";

import { useState } from "react";
import { Check, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface ColumnMappingModalProps {
  ledgerHeaders: string[];
  bankHeaders: string[];
  suggestedMappings: { ledgerColumn: string; bankColumn: string; confidence: number }[];
  ledgerPreview: Record<string, unknown>[];
  bankPreview: Record<string, unknown>[];
  onConfirm: (mappings: { ledgerColumn: string; bankColumn: string }[]) => void;
  onCancel: () => void;
  isLoading: boolean;
}

export function ColumnMappingModal({
  ledgerHeaders,
  bankHeaders,
  suggestedMappings,
  ledgerPreview,
  bankPreview,
  onConfirm,
  onCancel,
  isLoading,
}: ColumnMappingModalProps) {
  const [mappings, setMappings] = useState<
    { ledgerColumn: string; bankColumn: string }[]
  >(
    suggestedMappings.map((m) => ({
      ledgerColumn: m.ledgerColumn,
      bankColumn: m.bankColumn,
    }))
  );

  const handleMappingChange = (index: number, bankColumn: string) => {
    const newMappings = [...mappings];
    newMappings[index] = { ...newMappings[index], bankColumn };
    setMappings(newMappings);
  };

  const handleAddMapping = () => {
    setMappings([...mappings, { ledgerColumn: "", bankColumn: "" }]);
  };

  const handleRemoveMapping = (index: number) => {
    setMappings(mappings.filter((_, i) => i !== index));
  };

  const handleLedgerColumnChange = (index: number, ledgerColumn: string) => {
    const newMappings = [...mappings];
    newMappings[index] = { ...newMappings[index], ledgerColumn };
    setMappings(newMappings);
  };

  const validMappings = mappings.filter(
    (m) => m.ledgerColumn && m.bankColumn
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ArrowRight className="h-5 w-5" />
                Column Mapping
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Review and confirm how columns from your ledger map to your bank statement
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCancel} disabled={isLoading}>
                Cancel
              </Button>
              <Button
                onClick={() => onConfirm(validMappings)}
                disabled={validMappings.length === 0 || isLoading}
              >
                {isLoading ? "Running..." : "Confirm & Reconcile"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Mappings */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Column Mappings</h3>
              <Button variant="outline" size="sm" onClick={handleAddMapping}>
                Add Mapping
              </Button>
            </div>
            <div className="space-y-2">
              {mappings.map((mapping, index) => {
                const suggestion = suggestedMappings.find(
                  (s) =>
                    s.ledgerColumn === mapping.ledgerColumn &&
                    s.bankColumn === mapping.bankColumn
                );

                return (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 border rounded-lg"
                  >
                    <Select
                      value={mapping.ledgerColumn || undefined}
                      onValueChange={(v) => v && handleLedgerColumnChange(index, v)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Ledger column" />
                      </SelectTrigger>
                      <SelectContent>
                        {ledgerHeaders.map((h) => (
                          <SelectItem key={h} value={h}>
                            {h}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />

                    <Select
                      value={mapping.bankColumn || undefined}
                      onValueChange={(v) => v && handleMappingChange(index, v)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Bank column" />
                      </SelectTrigger>
                      <SelectContent>
                        {bankHeaders.map((h) => (
                          <SelectItem key={h} value={h}>
                            {h}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {suggestion && (
                      <Badge
                        variant={suggestion.confidence > 0.8 ? "default" : "secondary"}
                        className="shrink-0"
                      >
                        {suggestion.confidence > 0.8 ? (
                          <Check className="h-3 w-3 mr-1" />
                        ) : (
                          <AlertTriangle className="h-3 w-3 mr-1" />
                        )}
                        {Math.round(suggestion.confidence * 100)}%
                      </Badge>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0"
                      onClick={() => handleRemoveMapping(index)}
                    >
                      Remove
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h3 className="font-medium mb-3">Ledger Preview ({ledgerPreview.length} rows)</h3>
              <ScrollArea className="h-[300px] border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {ledgerHeaders.slice(0, 4).map((h) => (
                        <TableHead key={h} className="whitespace-nowrap">
                          {h}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ledgerPreview.map((row, i) => (
                      <TableRow key={i}>
                        {ledgerHeaders.slice(0, 4).map((h) => (
                          <TableCell key={h} className="text-sm">
                            {String(row[h] ?? "")}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>

            <div>
              <h3 className="font-medium mb-3">Bank Preview ({bankPreview.length} rows)</h3>
              <ScrollArea className="h-[300px] border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {bankHeaders.slice(0, 4).map((h) => (
                        <TableHead key={h} className="whitespace-nowrap">
                          {h}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bankPreview.map((row, i) => (
                      <TableRow key={i}>
                        {bankHeaders.slice(0, 4).map((h) => (
                          <TableCell key={h} className="text-sm">
                            {String(row[h] ?? "")}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
