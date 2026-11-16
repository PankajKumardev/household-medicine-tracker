export type ExpiryStatus = "safe" | "expiring_soon" | "expired";

export type Category = {
  category_id: number;
  category_name: string;
};

export type Medicine = {
  medicine_id: number;
  user_id: number;
  category_id: number;
  name: string;
  category_name: string;
  quantity: number;
  expiry_date: string;
  status: ExpiryStatus;
};

export type MedicineInput = {
  name: string;
  category_id: number;
  quantity: number;
  expiry_date: string;
};

export type DashboardData = {
  totalMedicines: number;
  expiredMedicines: number;
  expiringSoon: number;
  attention: Array<{
    medicine_id: number;
    name: string;
    expiry_date: string;
    status: "expired" | "expiring_soon";
  }>;
};

export type CategoryReportRow = {
  category_name: string;
  total_medicines: number;
};

export type QuantityLog = {
  log_id: number;
  medicine_id: number;
  medicine_name: string;
  old_quantity: number;
  new_quantity: number;
  changed_at: string;
};

export type MedicineFilters = {
  search?: string;
  category?: string;
  status?: string;
  sort?: string;
};

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError("Cannot reach the server. Start the backend on http://localhost:5000.");
  }

  if (!response.ok) {
    let message = "Request failed.";
    try {
      const body = (await response.json()) as { error?: unknown };
      if (typeof body.error === "string" && body.error.trim()) {
        message = body.error;
      }
    } catch {
      message = "Request failed.";
    }
    throw new ApiError(message);
  }

  return (await response.json()) as T;
}

export function getMedicines(filters: MedicineFilters = {}) {
  const params = new URLSearchParams();

  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.category && filters.category !== "all") params.set("category", filters.category);
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.sort) params.set("sort", filters.sort);

  const query = params.toString();
  return request<Medicine[]>(`/api/medicines${query ? `?${query}` : ""}`);
}

export function createMedicine(input: MedicineInput) {
  return request<Medicine>("/api/medicines", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateMedicine(id: number, input: MedicineInput) {
  return request<Medicine>(`/api/medicines/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function deleteMedicine(id: number) {
  return request<{ message: string }>(`/api/medicines/${id}`, {
    method: "DELETE",
  });
}

export function getCategories() {
  return request<Category[]>("/api/categories");
}

export function getDashboard() {
  return request<DashboardData>("/api/dashboard");
}

export function getCategoryReport() {
  return request<CategoryReportRow[]>("/api/reports/categories");
}

export function getLogs() {
  return request<QuantityLog[]>("/api/logs");
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "Cannot reach the server. Start the backend on http://localhost:5000.";
}
