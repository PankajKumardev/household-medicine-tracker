"use client";

import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/MedicineTable";
import { getDashboard, type DashboardData } from "@/lib/api";
import { formatIso } from "@/lib/format";

const fallback: DashboardData = {
  totalMedicines: 10,
  expiredMedicines: 3,
  expiringSoon: 4,
  attention: [
    { medicine_id: 1, name: "Paracetamol 500 mg", expiry_date: "45 days ago", status: "expired" },
    { medicine_id: 2, name: "Benadryl Cough Syrup", expiry_date: "12 days ago", status: "expired" },
    { medicine_id: 3, name: "Betadine Ointment", expiry_date: "3 days ago", status: "expired" },
    { medicine_id: 4, name: "Cetirizine 10 mg", expiry_date: "in 6 days", status: "expiring_soon" },
    { medicine_id: 5, name: "Amoxicillin 500 mg", expiry_date: "in 15 days", status: "expiring_soon" },
  ],
};

export function CabinetPeek() {
  const [dashboard, setDashboard] = useState<DashboardData>(fallback);

  useEffect(() => {
    let cancelled = false;
    getDashboard()
      .then((next) => {
        if (!cancelled) setDashboard(next);
      })
      .catch(() => {
        if (!cancelled) setDashboard(fallback);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const data = dashboard;
  const needLook = data.expiredMedicines + data.expiringSoon;
  const rows = data.attention.slice(0, 5);
  const live = data !== fallback;

  return (
    <div className="peek" data-ui aria-label="Cabinet">
      <section className="kpis" aria-label="Medicine statistics">
        <div className={needLook === 0 ? "kpi lead is-zero" : "kpi lead"}>
          <p className="kpi-label">Need a look</p>
          <p className="kpi-value num">{needLook}</p>
        </div>
        <div className="kpi">
          <p className="kpi-label">Total</p>
          <p className="kpi-value num">{data.totalMedicines}</p>
        </div>
        <div className="kpi">
          <p className="kpi-label">Expiring soon</p>
          <p className="kpi-value num">{data.expiringSoon}</p>
        </div>
        <div className="kpi">
          <p className="kpi-label">Expired</p>
          <p className="kpi-value num">{data.expiredMedicines}</p>
        </div>
      </section>
      <div className="panel">
        <header>
          <h2>Needs a look</h2>
        </header>
        <table>
          <tbody>
            {rows.map((medicine) => (
              <tr key={medicine.medicine_id}>
                <td className="identity">{medicine.name}</td>
                <td className="n">{live ? formatIso(medicine.expiry_date) : medicine.expiry_date}</td>
                <td>
                  <StatusBadge status={medicine.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
