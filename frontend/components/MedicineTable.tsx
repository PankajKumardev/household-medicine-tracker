import { Pencil, Trash2 } from "lucide-react";
import type { ExpiryStatus, Medicine } from "@/lib/api";
import { formatIso, statusLabel } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const statusClass: Record<ExpiryStatus, string> = {
  safe: "border-transparent bg-emerald-50 text-emerald-950",
  expiring_soon: "border-transparent bg-amber-50 text-amber-950",
  expired: "border-transparent bg-red-50 text-red-950",
};

export function StatusBadge({ status }: { status: ExpiryStatus }) {
  return (
    <Badge variant="outline" className={statusClass[status]}>
      {statusLabel(status)}
    </Badge>
  );
}

type MedicineTableProps = {
  medicines: Medicine[];
  onEdit: (medicine: Medicine) => void;
  onDelete: (medicine: Medicine) => void;
};

export function MedicineTable({ medicines, onEdit, onDelete }: MedicineTableProps) {
  return (
    <Card className="gap-0 py-0">
      <Table>
        <caption className="sr-only">Household medicines</caption>
        <TableHeader>
          <TableRow>
            <TableHead>Medicine</TableHead>
            <TableHead className="hidden sm:table-cell">Category</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead className="text-right">Expiry</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {medicines.map((medicine) => (
            <TableRow key={medicine.medicine_id}>
              <TableCell className="font-medium">
                {medicine.name}
                <span className="mt-1 block text-xs text-muted-foreground sm:hidden">
                  {medicine.category_name}
                </span>
              </TableCell>
              <TableCell className="hidden text-muted-foreground sm:table-cell">{medicine.category_name}</TableCell>
              <TableCell className="text-right tabular-nums">{medicine.quantity}</TableCell>
              <TableCell className="text-right tabular-nums">{formatIso(medicine.expiry_date)}</TableCell>
              <TableCell>
                <StatusBadge status={medicine.status} />
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${medicine.name}`}
                    onClick={() => onEdit(medicine)}
                  >
                    <Pencil strokeWidth={1.5} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    aria-label={`Delete ${medicine.name}`}
                    onClick={() => onDelete(medicine)}
                  >
                    <Trash2 strokeWidth={1.5} />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
