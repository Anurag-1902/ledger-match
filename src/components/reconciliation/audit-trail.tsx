"use client";

import { useState } from "react";
import { Clock, User, FileText, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";

const ITEMS_PER_PAGE = 20;

type AuditLogItem = {
  id: string;
  createdAt: Date;
  action: string;
  details: Record<string, string | number | boolean> | null;
  user: { name: string; email: string } | null;
};

export function AuditTrail() {
  const [page, setPage] = useState(0);

  const query = trpc.audit.list.useQuery({
    limit: ITEMS_PER_PAGE,
    offset: page * ITEMS_PER_PAGE,
  });

  const data = query.data as { logs: AuditLogItem[]; total: number } | undefined;
  const isLoading = query.isLoading;

  if (isLoading) {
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

  if (!data || data.logs.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium">No audit logs found</h3>
          <p className="text-muted-foreground mt-1">
            Audit logs will appear here when reconciliation runs are performed
          </p>
        </CardContent>
      </Card>
    );
  }

  const totalPages = Math.ceil((data.total || 0) / ITEMS_PER_PAGE);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Audit Trail
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {log.user ? (
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{log.user.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {log.user.email}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">System</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getActionVariant(log.action)}>
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {log.details ? (
                      <div className="text-sm space-y-1">
                        {log.details.ledgerFile && (
                          <div className="flex items-center gap-1">
                            <FileText className="h-3 w-3 text-muted-foreground" />
                            <span>
                              {String(log.details.ledgerFile)} +{" "}
                              {String(log.details.bankFile)}
                            </span>
                          </div>
                        )}
                        {log.details.matchedCount !== undefined && (
                          <p className="text-muted-foreground">
                            Matched: {String(log.details.matchedCount)} /{" "}
                            {Number(log.details.totalLedger || 0) + Number(log.details.totalBank || 0)}{" "}
                            transactions
                          </p>
                        )}
                        {log.details.status && (
                          <p className="text-muted-foreground">
                            Status: {String(log.details.status)}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page + 1} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function getActionVariant(action: string): "default" | "secondary" | "destructive" | "outline" {
  switch (action) {
    case "RECONCILIATION_RUN":
      return "default";
    case "MANUAL_REVIEW":
      return "secondary";
    case "SIGN_IN":
      return "outline";
    case "SIGN_OUT":
      return "outline";
    default:
      return "default";
  }
}
