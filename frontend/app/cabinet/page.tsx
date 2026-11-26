"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { MedicineForm } from "@/components/MedicineForm";
import { StatusBadge } from "@/components/MedicineTable";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  errorMessage,
  getCategories,
  getDashboard,
  type Category,
  type DashboardData,
  type Medicine,
} from "@/lib/api";
import { formatIso } from "@/lib/format";

const emptyDashboard: DashboardData = {
  totalMedicines: 0,
  expiredMedicines: 0,
  expiringSoon: 0,
  attention: [],
};

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardData>(emptyDashboard);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const [nextDashboard, nextCategories] = await Promise.all([getDashboard(), getCategories()]);
        if (cancelled) return;
        setDashboard(nextDashboard);
        setCategories(nextCategories);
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

  function handleSaved(medicine: Medicine) {
    setFormOpen(false);
    setMessage(`${medicine.name} saved.`);
    setReloadKey((value) => value + 1);
  }

  const needLook = dashboard.expiredMedicines + dashboard.expiringSoon;

  return (
    <div className="stack">
      <header className="title-row">
        <div>
          <h1>Cabinet</h1>
          <p className="sub">
            {loading
              ? "Checking expiry dates."
              : needLook === 0
                ? "Nothing is expired or due within 30 days."
                : `${needLook} ${needLook === 1 ? "pack is" : "packs are"} expired or due within 30 days.`}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setMessage("");
            setFormOpen(true);
          }}
        >
          <Plus strokeWidth={1.5} aria-hidden="true" />
          Add medicine
        </Button>
      </header>

      {message ? (
        <p className="flash" role="status">
          {message}
        </p>
      ) : null}

      {loading ? <KpiSkeleton /> : <KpiStrip dashboard={dashboard} needLook={needLook} />}

      {error ? (
        <div className="panel">
          <div className="body">
            <p className="alert" role="alert">
              Could not load the cabinet.
              <Button type="button" variant="outline" onClick={() => setReloadKey((value) => value + 1)}>
                Retry
              </Button>
            </p>
          </div>
        </div>
      ) : null}

      {!loading && !error && dashboard.totalMedicines === 0 ? (
        <div className="empty">
          <p>No medicines stored yet. Use Add medicine to record the first pack.</p>
        </div>
      ) : null}

      {!loading && !error && dashboard.totalMedicines > 0 ? (
        <Card className="gap-0 py-0">
          <CardHeader className="pt-4">
            <CardTitle>Needs a look</CardTitle>
          </CardHeader>
          {dashboard.attention.length === 0 ? (
            <div className="empty mx-4 mb-4">Nothing is expired or due in the next 30 days.</div>
          ) : (
            <Table>
              <caption className="sr-only">Medicines requiring attention</caption>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead className="text-right">Expiry</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.attention.map((medicine) => (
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
      ) : null}

      {formOpen ? (
        <MedicineForm
          mode="add"
          initial={null}
          categories={categories}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}

function KpiStrip({ dashboard, needLook }: { dashboard: DashboardData; needLook: number }) {
  return (
    <section className="kpis" aria-label="Medicine statistics">
      <div className={needLook === 0 ? "kpi lead is-zero" : "kpi lead"}>
        <p className="kpi-label">Need a look</p>
        <p className="kpi-value num">{needLook}</p>
      </div>
      <div className="kpi">
        <p className="kpi-label">Total medicines</p>
        <p className="kpi-value num">{dashboard.totalMedicines}</p>
      </div>
      <div className="kpi">
        <p className="kpi-label">Expiring soon</p>
        <p className="kpi-value num">{dashboard.expiringSoon}</p>
      </div>
      <div className="kpi">
        <p className="kpi-label">Expired</p>
        <p className="kpi-value num">{dashboard.expiredMedicines}</p>
      </div>
    </section>
  );
}

function KpiSkeleton() {
  return (
    <div className="kpis" aria-hidden="true">
      <p className="sr-only">Loading cabinet</p>
      {["look", "total", "soon", "expired"].map((key) => (
        <div key={key} className="kpi">
          <div className="skeleton" style={{ width: 96, height: 14 }} />
          <div className="skeleton" style={{ width: 40, height: 28, marginTop: 8 }} />
        </div>
      ))}
    </div>
  );
}
