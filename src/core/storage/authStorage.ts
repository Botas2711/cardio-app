import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PatientModel } from '../models';

const { SessionStorageModule } = NativeModules;

const STORAGE_KEY_AUTH_TOKEN = '@cardio_auth_token_v1';
const STORAGE_KEY_USER_EMAIL = '@cardio_user_email_v1';
const STORAGE_KEY_PATIENT_PROFILE = '@cardio_patient_profile_v1';

export interface StoredSessionData {
  token: string;
  email: string;
  patientProfile: PatientModel;
}

export const saveAuthSession = async (session: StoredSessionData): Promise<void> => {
  const profileJson = JSON.stringify(session.patientProfile || {});
  const cleanEmail = session.email.toLowerCase().trim();

  // 1. Guardar en SharedPreferences nativo de Android (inmune a cierres de app o fallos de JS)
  if (Platform.OS === 'android' && SessionStorageModule?.saveSession) {
    try {
      await SessionStorageModule.saveSession(session.token, cleanEmail, profileJson);
      console.log('[AuthStorage] Sesión guardada con éxito en SharedPreferences nativo para:', cleanEmail);
    } catch (nativeErr) {
      console.warn('[AuthStorage] Error en SessionStorageModule nativo:', nativeErr);
    }
  }

  // 2. Guardar también en AsyncStorage como redundancia
  try {
    await AsyncStorage.multiSet([
      [STORAGE_KEY_AUTH_TOKEN, session.token],
      [STORAGE_KEY_USER_EMAIL, cleanEmail],
      [STORAGE_KEY_PATIENT_PROFILE, profileJson],
    ]);
    console.log('[AuthStorage] Sesión guardada en AsyncStorage de respaldo para:', cleanEmail);
  } catch (asyncErr) {
    console.warn('[AuthStorage] Error en AsyncStorage:', asyncErr);
  }
};

export const loadAuthSession = async (): Promise<StoredSessionData | null> => {
  // 1. Intentar cargar primero de SharedPreferences nativo de Android
  if (Platform.OS === 'android' && SessionStorageModule?.loadSession) {
    try {
      const nativeData = await SessionStorageModule.loadSession();
      if (nativeData && nativeData.token && nativeData.email) {
        let profile: PatientModel | null = null;
        if (nativeData.profileJson) {
          try {
            profile = JSON.parse(nativeData.profileJson);
          } catch {}
        }
        console.log('[AuthStorage] Sesión cargada exitosamente desde SharedPreferences nativo para:', nativeData.email);
        return {
          token: nativeData.token,
          email: nativeData.email,
          patientProfile: profile as any,
        };
      }
    } catch (nativeErr) {
      console.warn('[AuthStorage] Error leyendo de SessionStorageModule nativo:', nativeErr);
    }
  }

  // 2. Intentar cargar de AsyncStorage de respaldo
  try {
    const items = await AsyncStorage.multiGet([
      STORAGE_KEY_AUTH_TOKEN,
      STORAGE_KEY_USER_EMAIL,
      STORAGE_KEY_PATIENT_PROFILE,
    ]);

    const token = items[0][1];
    const email = items[1][1];
    const profileJson = items[2][1];

    if (token && email) {
      let patientProfile: PatientModel | null = null;
      if (profileJson) {
        try {
          patientProfile = JSON.parse(profileJson);
        } catch {}
      }
      console.log('[AuthStorage] Sesión cargada desde AsyncStorage para:', email);
      return {
        token,
        email,
        patientProfile: patientProfile as any,
      };
    }
  } catch (asyncErr) {
    console.warn('[AuthStorage] Error leyendo de AsyncStorage:', asyncErr);
  }

  console.log('[AuthStorage] No se encontró ninguna sesión almacenada.');
  return null;
};

export const clearAuthSession = async (): Promise<void> => {
  if (Platform.OS === 'android' && SessionStorageModule?.clearSession) {
    try {
      await SessionStorageModule.clearSession();
      console.log('[AuthStorage] SharedPreferences nativo limpiado.');
    } catch (nativeErr) {
      console.warn('[AuthStorage] Error limpiando SharedPreferences nativo:', nativeErr);
    }
  }

  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEY_AUTH_TOKEN,
      STORAGE_KEY_USER_EMAIL,
      STORAGE_KEY_PATIENT_PROFILE,
    ]);
    console.log('[AuthStorage] AsyncStorage limpiado.');
  } catch (asyncErr) {
    console.warn('[AuthStorage] Error limpiando AsyncStorage:', asyncErr);
  }
};
