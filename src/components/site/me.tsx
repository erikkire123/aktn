"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Me =
  | { signedIn: false }
  | { signedIn: true; name: string; username: string | null; avatarUrl: string | null; isAdmin: boolean; rank: { name: string; discount: number } | null; robloxUsername: string | null };

const Ctx = createContext<{ me: Me | null; refresh: () => void }>({ me: null, refresh: () => {} });

export function MeProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const refresh = useCallback(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { signedIn: false }))
      .then(setMe)
      .catch(() => setMe({ signedIn: false }));
  }, []);
  useEffect(refresh, [refresh]);
  return <Ctx.Provider value={{ me, refresh }}>{children}</Ctx.Provider>;
}

export const useMe = () => useContext(Ctx).me;
