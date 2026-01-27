import { apiClient as client } from "./client"

export interface PublicApiConfig {
    public_api_key: string | null
    apiUrl: string | null
}

export const configApi = {
    getPublicApiConfig: () =>
        client.get<{ data: PublicApiConfig }>("/config/public-api"),

    generatePublicApiKey: () =>
        client.post<{ data: PublicApiConfig }>("/config/generate-public-api"),
}
