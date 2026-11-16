"use client";

import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/MedicineTable";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  errorMessage,
  getCategoryReport,
  getLogs,
  getMedicines,
  type CategoryReportRow,
  type Medicine,
  type QuantityLog,
} from "@/lib/api";
import { formatIso, formatTimestamp } from "@/lib/format";

export default function ReportsPage() {
  const [categories, setCategories] = useState<CategoryReportRow[]>([]);
  const [expired, setExpired] = useState<Medicine[]>([]);
  const [expiringSoon, setExpiringSoon] = useState<Medicine[]>([]);
  const [logs, setLogs] = useState<QuantityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const [categoryRows, expiredRows, soonRows, logRows] = await Promise.all([
          getCategoryReport(),
          getMedicines({ status: "expired", sort: "expiry_asc" }),
          getMedicines({ status: "expiring_soon", sort: "expiry_asc" }),
          getLogs(),
        ]);

        if (cancelled) return;
        setCategories(categoryRows);
        setExpired(expiredRows);
        setExpiringSoon(soonRows);
        setLogs(logRows);
      } catch (loadError) {
        if (!cancelled) setError(errorMessage(loadError));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const counted = categories.reduce((sum, row) => sum + row.total_medicines, 0);

  return (
    <div className="stack">
      <header className="title-row">
        <div>
          <h1>Reports</h1>
          <p className="sub">
            {loading ? "Grouping the cabinet." : `${counted} packs across ${categories.length} categories.`}
          </p>
        </div>
      </header>

      {error ? (
        <p className="alert" role="alert">
          Could not load the reports.
          <Button type="button" variant="outline" onClick={() => setReloadKey((value) => value + 1)}>
            Retry
          </Button>
        </p>
      ) : null}

      {loading ? (
        <div className="layout-grid" aria-hidden="true">
          <p className="sr-only">Loading reports</p>
          <div className="span-5 panel">
            <div className="body">
              <div className="skeleton" style={{ height: 160 }} />
            </div>
          </div>
          <div className="span-7 panel">
            <div className="body">
              <div className="skeleton" style={{ height: 160 }} />
            </div>
          </div>
        </div>
      ) : null}

      {!loading && !error ? (
        <div className="stack">
          <section>
            <header className="title-row" style={{ marginBottom: 8 }}>
              <h2 style={{ fontSize: 16, fontWeight: 600 }}>By category</h2>
            </header>
            {categories.length === 0 ? (
              <div className="empty">Add a medicine to see category totals.</div>
            ) : (
              <div className="cats" aria-label="Medicines grouped by category">
                {categories.map((row) => (
                  <div key={row.category_name} className="kpi">
                    <p className="kpi-label">{row.category_name}</p>
                    <p className="kpi-value num">{row.total_medicines}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <ExpiryList title="Expired" medicines={expired} empty="No medicines are expired." />
          <ExpiryList title="Expiring soon" medicines={expiringSoon} empty="No medicines expire in the next 30 days." />

          <Card className="gap-0 py-0">
            <CardHeader className="pt-4">
              <CardTitle>Quantity changes</CardTitle>
              <CardDescription>
                {logs.length} logged. A row appears when a quantity changes. SQLite writes it with a trigger.
              </CardDescription>
            </CardHeader>
            {logs.length === 0 ? (
              <div className="empty mx-4 mb-4">No quantity changes yet. Edit a quantity on Medicines.</div>
            ) : (
              <Table>
                <caption className="sr-only">Quantity changes written by the database trigger</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>ID</TableHead>
                    <TableHead className="text-right">Old</TableHead>
                    <TableHead className="text-right">New</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.log_id}>
                      <TableCell className="font-medium">{log.medicine_name}</TableCell>
                      <TableCell className="tabular-nums">{log.medicine_id}</TableCell>
                      <TableCell className="text-right tabular-nums">{log.old_quantity}</TableCell>
                      <TableCell className="text-right tabular-nums">{log.new_quantity}</TableCell>
                      <TableCell className="text-right">{formatTimestamp(log.changed_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function ExpiryList({ title, medicines, empty }: { title: string; medicines: Medicine[]; empty: string }) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="pt-4">
        <CardTitle>
          {title}
          <span className="ml-2 text-sm font-normal text-muted-foreground">{medicines.length}</span>
        </CardTitle>
      </CardHeader>
      {medicines.length === 0 ? (
        <div className="empty mx-4 mb-4">{empty}</div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Medicine</TableHead>
              <TableHead className="text-right">Expiry</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {medicines.map((medicine) => (
              <TableRow key={medicine.medicine_id}>
                <TableCell className="font-medium">{medicine.name}</TableCell>
                <TableCell className="text-right tabular-nums">{formatIso(medicine.expiry_date)}</TableCell>
                <TableCell>
                  <StatusBadge status={medicine.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
