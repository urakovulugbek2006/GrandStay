"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

/**
 * Guard for guest-only pages. Redirects to the guest login page when the
 * visitor is not signed in as a Client. Returns the auth state so pages can
 * render a loader while hydrating.
 *
 * Pass `redirect = false` for pages that are usable anonymously but want to
 * know whether a guest is signed in (e.g. the landing page).
 */
export function useGuestAuth(redirect = true) {
  const { user, isLoading } = useAuthStore();
  const router = useRouter();

  const isGuest = !!user && user.role === "Client";
  const needsLogin = redirect && !isLoading && !isGuest;

  useEffect(() => {
    if (needsLogin) {
      const next =
        typeof window !== "undefined"
          ? window.location.pathname + window.location.search
          : "";
      router.push(`/guest/login?next=${encodeURIComponent(next)}`);
    }
  }, [needsLogin, router]);

  return { user, isLoading, isGuest };
}
