// lib/apiClient.ts
import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { toast } from "react-toastify";
import { networkLogStore } from "./networkLogStore";

export interface ApiClientOptions {
  baseURL: string;
  /** A friendly name for this client instance (shown in network logs) */
  name?: string;
  /**
   * Attach the signed-in user's access token to every request (default true).
   * Only enable for this app's own APIs: never for third-party or user-supplied URLs.
   */
  withAuth?: boolean;
}

export interface ApiConfig {
  auth_type?: "Bearer" | "Custom";
  auth_token?: string;
  customHeaders?: Record<string, string>;
  axios_config?: AxiosRequestConfig;
}

type NetworkLogRequestConfig = InternalAxiosRequestConfig & {
  _networkLogId?: string;
  _networkLogStart?: number;
};

type ApiClientError = {
  message: string;
  status?: number;
  data?: unknown;
};

export class ApiClient {
  private client: AxiosInstance;
  private name: string;

  constructor(options: ApiClientOptions) {
    this.name = options.name || options.baseURL;
    this.client = axios.create({
      baseURL: options.baseURL,
    });

    // ── Network Log: Request Interceptor ──────────────────────────
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const id = networkLogStore.addEntry({
          source: this.name,
          method: (config.method || "GET").toUpperCase(),
          url: config.url || "",
          fullUrl: `${config.baseURL || ""}${config.url || ""}`,
          status: null,
          statusText: "",
          startTime: Date.now(),
          endTime: null,
          duration: null,
          requestHeaders: this.flattenHeaders(config.headers),
          responseHeaders: {},
          requestBody: config.data ?? null,
          responseBody: null,
          error: null,
          pending: true,
          size: null,
        });
        // Stash the log-entry id on the config so the response interceptor can find it
        const requestConfig = config as NetworkLogRequestConfig;
        requestConfig._networkLogId = id;
        requestConfig._networkLogStart = performance.now();
        return config;
      },
      (error) => {
        return Promise.reject(error);
      },
    );

    // ── Network Log: Response Interceptor (success) ───────────────
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        const requestConfig = response.config as NetworkLogRequestConfig;
        const id = requestConfig._networkLogId;
        const start = requestConfig._networkLogStart;
        if (id) {
          const size = this.estimateSize(response.data);
          networkLogStore.updateEntry(id, {
            status: response.status,
            statusText: response.statusText,
            endTime: Date.now(),
            duration:
              start !== undefined
                ? Math.round(performance.now() - start)
                : null,
            responseHeaders: this.flattenHeaders(response.headers),
            responseBody: response.data,
            pending: false,
            size,
          });
        }
        return response;
      },
      async (error) => {
        // ── Network Log: Response Interceptor (error) ─────────────
        const config = error.config || error.response?.config;
        const id: string | undefined = config?._networkLogId;
        const start: number | undefined = config?._networkLogStart;
        if (id) {
          networkLogStore.updateEntry(id, {
            status: error.response?.status ?? null,
            statusText: error.response?.statusText ?? "",
            endTime: Date.now(),
            duration:
              start !== undefined
                ? Math.round(performance.now() - start)
                : null,
            responseHeaders: error.response
              ? this.flattenHeaders(error.response.headers)
              : {},
            responseBody: error.response?.data ?? null,
            error:
              error.response?.data?.message ||
              error.message ||
              "Something went wrong",
            pending: false,
            size: error.response
              ? this.estimateSize(error.response.data)
              : null,
          });
        }

        const customError: ApiClientError = {
          message:
            error.response?.data?.message ||
            error.message ||
            "Something went wrong",
          status: error.response?.status,
          data: error.response?.data,
        };

        await this.handleErrorStatus(customError.status);
        return Promise.reject(customError);
      },
    );

    // ── Auth: Request Interceptor ─────────────────────────────────
    // Registered last so it runs first (axios runs request interceptors in reverse order).
    if (options.withAuth ?? true) {
      this.client.interceptors.request.use(async (config) => {
        if (typeof window === "undefined" || config.headers.Authorization) {
          return config;
        }
        const { getAccessToken } = await import("./auth/authService");
        const token = await getAccessToken();
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
      });
    }
  }

  /** Central, user-facing handling of HTTP error statuses. */
  private async handleErrorStatus(status?: number) {
    if (status === undefined) {
      toast.error("Network error: unable to reach the server.");
    } else if (status === 400) {
      toast.error("Invalid data provided.");
    } else if (status === 401) {
      // Token rejected: drop the session. <RequireAuth> then redirects to sign in.
      toast.error("Your session has expired. Please sign in again.");
      if (typeof window !== "undefined") {
        const { userManager } = await import("./auth/authService");
        await userManager.removeUser();
      }
    } else if (status === 403) {
      toast.error("You don't have permission to do that.");
    } else if (status >= 500) {
      toast.error("Server error. Please try again later.");
    }
    // 404 is left to the calling page (e.g. to show a "not found" state).
  }

  /** Flatten axios headers object to Record<string, string> */
  private flattenHeaders(headers: unknown): Record<string, string> {
    if (!headers) return {};
    const flat: Record<string, string> = {};
    if (
      typeof headers === "object" &&
      headers !== null &&
      "forEach" in headers &&
      typeof (headers as { forEach?: unknown }).forEach === "function"
    ) {
      (
        headers as {
          forEach: (callback: (value: string, key: string) => void) => void;
        }
      ).forEach((value: string, key: string) => {
        flat[key] = value;
      });
    } else if (typeof headers === "object" && headers !== null) {
      Object.entries(headers as Record<string, unknown>).forEach(
        ([key, value]) => {
          if (typeof value === "string") {
            flat[key] = value;
          } else if (value !== undefined && value !== null) {
            flat[key] = String(value);
          }
        },
      );
    }
    return flat;
  }

  /** Rough byte-size estimate for response body */
  private estimateSize(data: unknown): number | null {
    if (data === null || data === undefined) return null;
    try {
      const str = typeof data === "string" ? data : JSON.stringify(data);
      return new Blob([str]).size;
    } catch {
      return null;
    }
  }

  private buildConfig(apiConfig?: ApiConfig): AxiosRequestConfig {
    const config: AxiosRequestConfig = {
      ...apiConfig?.axios_config,
      headers: {
        ...(apiConfig?.axios_config?.headers ?? {}),
      },
    };

    if (apiConfig?.auth_token) {
      const type = apiConfig.auth_type ?? "Bearer";
      config.headers!["Authorization"] = `${type} ${apiConfig.auth_token}`;
    }

    if (apiConfig?.customHeaders) {
      config.headers = {
        ...config.headers,
        ...apiConfig.customHeaders,
      };
    }

    return config;
  }

  get<T>(url: string, apiConfig?: ApiConfig) {
    return this.client.get<T>(url, this.buildConfig(apiConfig));
  }

  post<T>(url: string, data?: unknown, apiConfig?: ApiConfig) {
    return this.client.post<T>(url, data, this.buildConfig(apiConfig));
  }

  put<T>(url: string, data?: unknown, apiConfig?: ApiConfig) {
    return this.client.put<T>(url, data, this.buildConfig(apiConfig));
  }

  delete<T>(url: string, apiConfig?: ApiConfig) {
    return this.client.delete<T>(url, this.buildConfig(apiConfig));
  }
}
