import { NativeModules, Vibration, Platform } from 'react-native';

const { AlertSoundModule } = NativeModules;

/**
 * Reproduce el sonido de alerta crítica (chime suave estilo Apple) y vibración sutil
 * solo si las notificaciones están habilitadas en las preferencias del usuario.
 */
export const playCriticalAlertSound = (isSoundEnabled: boolean = true): void => {
  if (!isSoundEnabled) {
    return;
  }

  // En Android, AlertSoundModule genera un chime armónico ligero estilo Apple con vibración suave
  if (Platform.OS === 'android' && AlertSoundModule?.playCriticalAlertSound) {
    try {
      AlertSoundModule.playCriticalAlertSound();
      return;
    } catch (soundError) {
      console.warn('Error al invocar módulo nativo de sonido:', soundError);
    }
  }

  // Fallback genérico para otras plataformas
  try {
    Vibration.vibrate([0, 150, 100, 200]);
  } catch (vibrationError) {
    console.warn('Error al activar vibración háptica:', vibrationError);
  }
};
