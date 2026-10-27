import { Platform } from 'react-native';
import Constants from 'expo-constants';

// URL de producción en Railway (Reemplaza con tu dominio generado en Railway)
export const PRODUCTION_API_BASE_URL = 'https://cardio-backend-production.up.railway.app';

// Determina dinámicamente la URL base del backend según el entorno de ejecución
const resolveApiBaseUrl = (): string => {
  // En modo Release (APK de producción instalada en el celular), apuntar directamente al backend en Railway
  if (!__DEV__) {
    return PRODUCTION_API_BASE_URL;
  }

  if (Platform.OS === 'web') {
    return 'http://localhost:8080';
  }

  // Expo Go expone la IP local de la computadora en hostUri (ej. "192.168.18.36:8081")
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const hostIp = hostUri.split(':')[0];
    if (hostIp) {
      return `http://${hostIp}:8080`;
    }
  }

  // Fallback si no está disponible hostUri en Android físico durante desarrollo
  if (Platform.OS === 'android') {
    return 'http://192.168.18.36:8080';
  }

  return 'http://localhost:8080';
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
  const url = `${currentApiBaseUrl}${endpoint}`;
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

  const response = await fetch(url, fetchConfig);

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

  // Manejo de respuestas 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
};
