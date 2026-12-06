"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function HomeRedirectGuard() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const isAdmin =
      profile?.role === "admin" ||
      (profile?.phone || user?.phoneNumber || "").replace(/\D/g, "").endsWith("7525009428");

    if (profile || user) {
      router.replace(isAdmin ? "/admin" : "/study_v2/study");
    }
  }, [loading, profile, user, router]);

  return null;
}
