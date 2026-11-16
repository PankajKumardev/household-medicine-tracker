"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { MedicineForm } from "@/components/MedicineForm";
import { MedicineTable } from "@/components/MedicineTable";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  deleteMedicine,
  errorMessage,
  getCategories,
  getMedicines,
  type Category,
  type Medicine,
} from "@/lib/api";

export default function MedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("expiry_asc");
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [formMode, setFormMode] = useState<"add" | "edit" | null>(null);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Medicine | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getCategories()
      .then((rows) => {
        if (!cancelled) setCategories(rows);
      })
      .catch((loadError) => {
        if (!cancelled) setError(errorMessage(loadError));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadMedicines() {
      setLoading(true);
      setError("");

      try {
        const rows = await getMedicines({ search, category, status, sort });
        if (cancelled) return;
        setMedicines(rows);
        setHasLoaded(true);
      } catch (loadError) {
        if (!cancelled) setError(errorMessage(loadError));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadMedicines();

    return () => {
      cancelled = true;
    };
  }, [search, category, status, sort, reloadKey]);

  function handleSaved(medicine: Medicine) {
    setFormMode(null);
    setEditing(null);
    setMessage(`${medicine.name} saved.`);
    setReloadKey((value) => value + 1);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setError("");

    try {
      await deleteMedicine(pendingDelete.medicine_id);
      setMessage(`${pendingDelete.name} deleted.`);
      setPendingDelete(null);
      setReloadKey((value) => value + 1);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setDeleting(false);
    }
  }

  const filtersActive = search.trim() !== "" || category !== "all" || status !== "all";

  const shown = hasLoaded ? medicines.length : 0;

  return (
    <div className="stack">
      <header className="title-row">
        <div>
          <h1>Medicines</h1>
          <p className="sub">
            {hasLoaded
              ? filtersActive
                ? `${shown} ${shown === 1 ? "pack matches" : "packs match"}.`
                : `${shown} ${shown === 1 ? "pack" : "packs"} in the cabinet.`
              : "Loading the cabinet."}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setMessage("");
            setEditing(null);
            setFormMode("add");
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

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <div className="filters">
        <div className="field">
          <Label htmlFor="medicine-search">Search</Label>
          <Input
            id="medicine-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name"
          />
        </div>
        <div className="field">
          <Label htmlFor="medicine-category-filter">Category</Label>
          <Select value={category} onValueChange={(value) => value && setCategory(value)}>
            <SelectTrigger id="medicine-category-filter" className="w-full">
              <SelectValue>
                {(value) =>
                  value === "all"
                    ? "All categories"
                    : (categories.find((item) => String(item.category_id) === value)?.category_name ?? "All categories")
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((item) => (
                <SelectItem key={item.category_id} value={String(item.category_id)}>
                  {item.category_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="field">
          <Label htmlFor="medicine-status-filter">Status</Label>
          <Select value={status} onValueChange={(value) => value && setStatus(value)}>
            <SelectTrigger id="medicine-status-filter" className="w-full">
              <SelectValue>
                {(value) =>
                  value === "expired" ? "Expired" : value === "expiring_soon" ? "Expiring soon" : value === "safe" ? "Safe" : "All statuses"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="safe">Safe</SelectItem>
              <SelectItem value="expiring_soon">Expiring soon</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="field">
          <Label htmlFor="medicine-sort">Expiry</Label>
          <Select value={sort} onValueChange={(value) => value && setSort(value)}>
            <SelectTrigger id="medicine-sort" className="w-full">
              <SelectValue>{(value) => (value === "expiry_desc" ? "Latest first" : "Soonest first")}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="expiry_asc">Soonest first</SelectItem>
              <SelectItem value="expiry_desc">Latest first</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading && !hasLoaded ? (
        <Card aria-hidden="true">
          <p className="sr-only">Loading medicines</p>
          <div className="skeleton" style={{ height: 28, marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 220 }} />
        </Card>
      ) : null}

      {hasLoaded && medicines.length === 0 ? (
        <Card className="empty border-dashed">
          <p>
            {filtersActive
              ? "No medicines match. Try another name, category, or status."
              : "No medicines stored yet. Use Add medicine to record the first pack."}
          </p>
        </Card>
      ) : null}

      {hasLoaded && medicines.length > 0 ? (
        <div aria-busy={loading}>
          <MedicineTable
            medicines={medicines}
            onEdit={(medicine) => {
              setMessage("");
              setEditing(medicine);
              setFormMode("edit");
            }}
            onDelete={(medicine) => {
              setMessage("");
              setPendingDelete(medicine);
            }}
          />
        </div>
      ) : null}

      {formMode ? (
        <MedicineForm
          key={formMode === "edit" && editing ? `edit-${editing.medicine_id}` : "add"}
          mode={formMode === "edit" ? "edit" : "add"}
          initial={editing}
          categories={categories}
          onClose={() => {
            setFormMode(null);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      ) : null}

      <DeleteDialog
        medicine={pendingDelete}
        deleting={deleting}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
        onConfirm={() => {
          void confirmDelete();
        }}
      />
    </div>
  );
}

function DeleteDialog({
  medicine,
  deleting,
  onCancel,
  onConfirm,
}: {
  medicine: Medicine | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={medicine !== null}
      onOpenChange={(open) => {
        if (!open && !deleting) onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete medicine</DialogTitle>
          <DialogDescription>
            {medicine ? `Delete ${medicine.name}? Its quantity log will also be removed.` : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={deleting}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm} disabled={deleting}>
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
