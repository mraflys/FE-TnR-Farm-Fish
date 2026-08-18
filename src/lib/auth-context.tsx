"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError, errorMessage } from "./api-client";
import type { AuthUser } from "./auth";

// Satu fetch /auth/me untuk seluruh dashboard (dedup): AuthProvider di layout
// menyimpan hasilnya di context; sidebar dan halaman memakai hook ini tanpa
// request tambahan. 401 sampai di sini berarti silent refresh di api-client
// sudah gagal -> sesi benar-benar habis -> kembali ke login.
interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  error: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [value, setValue] = useState<AuthContextValue>({
    user: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    apiFetch<AuthUser>("/auth/me")
      .then((user) => {
        if (!cancelled) setValue({ user, loading: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          // Redirect di sini, bukan di tiap pemakai hook (satu jalur keluar).
          router.replace("/login");
          setValue({ user: null, loading: false, error: null });
          return;
        }
        setValue({
          user: null,
          loading: false,
          error: errorMessage(err, "Gagal memuat sesi, coba muat ulang halaman."),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthUser(): AuthContextValue {
  return useContext(AuthContext);
}
