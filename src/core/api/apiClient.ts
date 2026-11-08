import { Platform } from 'react-native';
import Constants from 'expo-constants';

// ============================================================================
// CONFIGURACIÓN DE URL DEL BACKEND (SPRING BOOT EN RAILWAY / PRODUCCIÓN)
// ============================================================================
export const ACTIVE_API_BASE_URL = 'https://cardio-backend-production-3127.up.railway.app';

// Lista de URLs candidatas para tolerancia y alta disponibilidad
export const FALLBACK_API_BASE_URLS: string[] = [
  'https://cardio-backend-production-3127.up.railway.app',
  'http://192.168.18.34:8080',
  'http://localhost:8080',
];
// ============================================================================

export const PRODUCTION_API_BASE_URL = ACTIVE_API_BASE_URL;

// Determina dinámicamente la URL base del backend según el entorno de ejecución
const resolveApiBaseUrl = (): string => {
  // En modo Release (APK instalada en el dispositivo físico), usar la URL activa configurada
  if (!__DEV__) {
    return ACTIVE_API_BASE_URL;
  }

  if (Platform.OS === 'web') {
    return 'http://localhost:8080';
  }

  // Si está corriendo en Expo Go / desarrollo, usar ACTIVE_API_BASE_URL por defecto
  return ACTIVE_API_BASE_URL;
};

export const DEFAULT_API_BASE_URL = resolveApiBaseUrl();
console.log('[ApiClient] Backend Base URL configurada en:', DEFAULT_API_BASE_URL);

let currentApiBaseUrl: string = DEFAULT_API_BASE_URL;
let currentAuthToken: string | null = null;

export const setApiBaseUrl = (newUrl: string): void => {
  currentApiBaseUrl = newUrl;
};

export const getApiBaseUrl = (): string => {
  return currentApiBaseUrl;
};

export const setAuthToken = (token: string | null): void => {
  currentAuthToken = token;
};

export const getAuthToken = (): string | null => {
  return currentAuthToken;
};

interface RequestOptions {
  headers?: Record<string, string>;
  body?: any;
}

export const requestApi = async <T>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  options?: RequestOptions
): Promise<T> => {
  const candidateUrls: string[] = [
    currentApiBaseUrl,
    ...FALLBACK_API_BASE_URLS,
  ].filter((url, index, arr) => arr.indexOf(url) === index);

  let lastNetworkError: any = null;

  for (const baseUrl of candidateUrls) {
    const url = `${baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options?.headers || {}),
    };

    if (currentAuthToken) {
      headers['Authorization'] = `Bearer ${currentAuthToken}`;
    }

    const fetchConfig: RequestInit = {
      method,
      headers,
    };

    if (options?.body && method !== 'GET') {
      fetchConfig.body = JSON.stringify(options.body);
    }

    try {
      const abortController = new AbortController();
      const timeoutTimer = setTimeout(() => abortController.abort(), 3500);

      const response = await fetch(url, {
        ...fetchConfig,
        signal: abortController.signal,
      });
      clearTimeout(timeoutTimer);

      if (!response.ok) {
        let errorMessage = `Error HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorJson = await response.json();
          if (errorJson.mensaje) {
            errorMessage = errorJson.mensaje;
          } else if (errorJson.message) {
            errorMessage = errorJson.message;
          }
        } catch {
          // Ignorar si no es JSON
        }
        throw new Error(errorMessage);
      }

      // Conmutación dinámica: si funcionó en un baseUrl alternativo, adoptarlo como base activa
      if (currentApiBaseUrl !== baseUrl) {
        console.log(`[ApiClient] Conmutación exitosa a base URL activa: ${baseUrl}`);
        currentApiBaseUrl = baseUrl;
      }

      // Manejo de respuestas 204 No Content
      if (response.status === 204) {
        return {} as T;
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return (await response.json()) as T;
      }
      return (await response.text()) as unknown as T;
    } catch (err: any) {
      lastNetworkError = err;
      // Si el servidor contestó con un error HTTP de negocio (4xx / 5xx), propagar de inmediato
      if (err?.message && err.message.startsWith('Error HTTP')) {
        throw err;
      }
      console.warn(`[ApiClient] Conexión fallida con ${baseUrl}${endpoint}:`, err?.message || err);
      // Continuar al siguiente baseUrl candidato
    }
  }

  throw lastNetworkError || new Error('No se pudo conectar con el servidor.');
};
