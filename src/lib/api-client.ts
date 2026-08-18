// API client: wrapper fetch dengan timeout, error ternormalisasi,
// dan envelope seragam BE { success, data } / { success, error }.
// Disediakan di T1, mulai dipakai halaman-halaman di T2.
// Jalur kanonik ke BE = rewrite next.config.ts (knob: BACKEND_URL),
// jadi base selalu "/api" (relatif) - bebas CORS.

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const BASE_URL = "/api";
const DEFAULT_TIMEOUT_MS = 15_000;

// Silent refresh: saat access token kadaluarsa (TTL 15 menit) satu request
// 401 memicu POST /auth/refresh sekali; cookie baru di-set otomatis oleh
// browser, lalu request asli di-retry. Satu promise untuk seluruh halaman
// (request 401 bersamaan tidak memicu refresh ganda).
let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export interface EnvelopeSuccess<T> {
  success: true;
  data: T;
}

// Pesan error terstandar untuk UI. apiFetch hanya melempar ApiError; error
// lain (unexpected) memakai fallback per-konteks.
export function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

// Buka envelope seragam BE `{success,data}`; bentuk lain = kontrak menyimpang,
// tolak (jangan diserap diam-diam). Dipakai apiFetch dan proxy.ts (guard
// server) agar parsing envelope satu sumber.
export function unwrapEnvelope<T>(raw: unknown): T {
  const envelope = raw as EnvelopeSuccess<T> | null;
  if (envelope?.success === true) {
    return envelope.data;
  }
  throw new ApiError(
    0,
    "Respons server tidak sesuai format yang diharapkan.",
    "INVALID_RESPONSE",
  );
}

interface EnvelopeFailure {
  success: false;
  error: { code: string; message: string; [key: string]: unknown };
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;
  if (init?.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // perform(retried): retried=true hanya lewat jalur silent refresh di bawah;
  // request asli yang gagal 401 di-retry SATU KALI setelah refresh berhasil.
  const perform = async (retried: boolean): Promise<T> => {
    // Timeout wajib: dependency eksternal tidak boleh menggantung UI
    // selamanya. Timer dibuat PER ATTEMPT - attempt pertama yang lambat
    // tidak boleh menghabiskan jatah waktu attempt retry.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    let res: Response;
    try {
      res = await fetch(`${BASE_URL}${path}`, {
        ...init,
        headers,
        credentials: init?.credentials ?? "include", // cookie httpOnly ikut terkirim
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      const aborted =
        err instanceof DOMException && err.name === "AbortError";
      throw new ApiError(
        0,
        aborted
          ? "Waktu permintaan habis. Coba lagi."
          : "Tidak dapat terhubung ke server. Coba lagi nanti.",
        aborted ? "TIMEOUT" : "NETWORK_ERROR",
      );
    }

    // Access token kadaluarsa -> silent refresh sekali, lalu ulangi request.
    // Endpoint refresh sendiri dikecualikan (memicu refresh = loop tak
    // berujung). Timer attempt pertama dibersihkan: attempt retry punya
    // jatah waktu sendiri.
    if (res.status === 401 && !retried && !path.startsWith("/auth/refresh")) {
      clearTimeout(timer);
      if (await refreshSession()) {
        return perform(true);
      }
    }

    clearTimeout(timer);

    if (res.status === 204) {
      return undefined as T;
    }

    let raw: unknown = null;
    try {
      raw = await res.json();
    } catch {
      // respons non-JSON -> fallback
    }

    if (!res.ok) {
      const failure = raw as EnvelopeFailure | null;
      throw new ApiError(
        res.status,
        failure?.error?.message ?? `Terjadi kesalahan (HTTP ${res.status})`,
        failure?.error?.code ?? "HTTP_ERROR",
      );
    }

    return unwrapEnvelope<T>(raw);
  };

  return perform(false);
}
