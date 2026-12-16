import { useState, useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../../context/AuthProvider";
import PickupService from "../../services/pickup.service";

export interface PendingPickupsSummary {
  total: number;
  perPost: Map<number, number>;
}

export function usePendingRequestsSummary(): {
  summary: PendingPickupsSummary;
  loading: boolean;
  refresh: () => Promise<void>;
} {
  const { user } = useAuth();
  const [summary, setSummary] = useState<PendingPickupsSummary>({ total: 0, perPost: new Map() });
  const [loading, setLoading] = useState(true);
  const userId = user?.id;

  const load = useCallback(async () => {
    if (userId == null) {
      setSummary({ total: 0, perPost: new Map() });
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      let total = 0;
      const perPost = new Map<number, number>();
      const pendingPickups = await PickupService.getMyPendingPickupsSummary();
      for (const { post_id, count } of pendingPickups) {
        perPost.set(post_id, count);
        total += count;
      }

      setSummary({ total, perPost });
    } catch (e) {
      console.log("Failed to load pending pickups summary:", e);
      setSummary({ total: 0, perPost: new Map() });
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Refetch when screen focuses
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return { summary, loading, refresh: load };
}

export default usePendingRequestsSummary;
