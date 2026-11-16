"use client";

import { useState, type FormEvent } from "react";
import { createMedicine, errorMessage, updateMedicine, type Category, type Medicine } from "@/lib/api";
import { Button } from "@/components/ui/button";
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

type MedicineFormProps = {
  mode: "add" | "edit";
  initial: Medicine | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (medicine: Medicine) => void;
};

type FieldErrors = {
  name?: string;
  category?: string;
  quantity?: string;
  expiry?: string;
};

export function MedicineForm({ mode, initial, categories, onClose, onSaved }: MedicineFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [categoryId, setCategoryId] = useState(initial ? String(initial.category_id) : "");
  const [quantity, setQuantity] = useState(initial ? String(initial.quantity) : "1");
  const [expiry, setExpiry] = useState(initial ? initial.expiry_date.slice(0, 10) : "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedCategoryId = categoryId || (categories[0] ? String(categories[0].category_id) : "");

  function validate() {
    const nextErrors: FieldErrors = {};
    const trimmedName = name.trim();

    if (!trimmedName) nextErrors.name = "Medicine name is required.";
    else if (trimmedName.length > 80) nextErrors.name = "Medicine name must be 80 characters or fewer.";

    if (!/^\d+$/.test(selectedCategoryId)) nextErrors.category = "Invalid category ID.";

    if (!/^-?\d+$/.test(quantity.trim())) nextErrors.quantity = "Invalid quantity.";
    else if (Number(quantity) < 0) nextErrors.quantity = "Quantity cannot be negative.";
    else if (Number(quantity) > 9999) nextErrors.quantity = "Invalid quantity.";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      nextErrors.expiry = "Expiry date must be a valid date in YYYY-MM-DD format.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate();
    setFieldErrors(nextErrors);
    setFormError("");

    if (Object.keys(nextErrors).length > 0) return;

    const input = {
      name: name.trim(),
      category_id: Number(selectedCategoryId),
      quantity: Number(quantity),
      expiry_date: expiry,
    };

    setSaving(true);

    try {
      const saved =
        mode === "edit" && initial
          ? await updateMedicine(initial.medicine_id, input)
          : await createMedicine(input);
      onSaved(saved);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit medicine" : "Add medicine"}</DialogTitle>
          <DialogDescription>Name, category, quantity, and the date on the pack.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="medicine-name">Medicine name</Label>
            <Input
              id="medicine-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Paracetamol 500 mg"
              maxLength={80}
              disabled={saving}
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={fieldErrors.name ? "medicine-name-error" : undefined}
            />
            {fieldErrors.name ? (
              <p id="medicine-name-error" className="text-xs text-destructive">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="medicine-category">Category</Label>
            <Select
              value={selectedCategoryId}
              onValueChange={(value) => {
                if (value) setCategoryId(value);
              }}
              disabled={saving || categories.length === 0}
            >
              <SelectTrigger id="medicine-category" className="w-full" aria-invalid={fieldErrors.category ? true : undefined}>
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.category_id} value={String(category.category_id)}>
                    {category.category_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Tablet, syrup, capsule, cream, or other.</p>
            {fieldErrors.category ? <p className="text-xs text-destructive">{fieldErrors.category}</p> : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="medicine-quantity">Quantity</Label>
            <Input
              id="medicine-quantity"
              type="number"
              min={0}
              max={9999}
              step={1}
              inputMode="numeric"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              disabled={saving}
              aria-invalid={fieldErrors.quantity ? true : undefined}
            />
            <p className="text-xs text-muted-foreground">Units still at home.</p>
            {fieldErrors.quantity ? <p className="text-xs text-destructive">{fieldErrors.quantity}</p> : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="medicine-expiry">Expiry date</Label>
            <Input
              id="medicine-expiry"
              type="date"
              value={expiry}
              onChange={(event) => setExpiry(event.target.value)}
              disabled={saving}
              aria-invalid={fieldErrors.expiry ? true : undefined}
            />
            <p className="text-xs text-muted-foreground">The date printed on the pack.</p>
            {fieldErrors.expiry ? <p className="text-xs text-destructive">{fieldErrors.expiry}</p> : null}
          </div>

          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save medicine"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
