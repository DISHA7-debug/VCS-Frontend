import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type { SearchResultsDto } from "../types/api";

export async function searchPlatform(
  q: string,
  type: "all" | "repos" | "users" = "all"
): Promise<SearchResultsDto> {
  const { data } = await apiClient.get<SearchResultsDto>(`${V1_API_PREFIX}/search`, {
    params: { q, type, limit: 10 },
  });
  return data;
}
