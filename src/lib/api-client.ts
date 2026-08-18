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

interface EnvelopeSuccess<T> {
  success: true;
  data: T;
}

interface EnvelopeFailure {
  success: false;
  error: { code: string; message: string; [key: string]: unknown };
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  // Timeout wajib: dependency eksternal tidak boleh menggantung UI selamanya
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  const headers = new Headers(init?.headers);
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;
  if (init?.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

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

  const envelope = raw as EnvelopeSuccess<T> | null;
  if (envelope?.success === true) {
    return envelope.data;
  }
  // BE menjamin envelope seragam di semua respons; bentuk lain = kontrak
  // menyimpang, jangan diserap diam-diam (contract drift).
  throw new ApiError(
    res.status,
    "Respons server tidak sesuai format yang diharapkan.",
    "INVALID_RESPONSE",
  );
}
