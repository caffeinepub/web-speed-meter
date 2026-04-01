import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SpeedRecord } from "../backend.d";
import { useActor } from "./useActor";

export function useGetAllRecords() {
  const { actor, isFetching } = useActor();
  return useQuery<SpeedRecord[]>({
    queryKey: ["speedRecords"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllRecords();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddSpeedRecord() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (speed: number) => {
      if (!actor) throw new Error("Actor not ready");
      await actor.addSpeedRecord(speed);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["speedRecords"] });
    },
  });
}

export function useClearHistory() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      await actor.clearHistory();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["speedRecords"] });
    },
  });
}
