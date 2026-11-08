export interface PatientModel {
  idPaciente: number;
  idUsuario?: number;
  correo?: string;
  dni: string;
  nombres: string;
  apellidos: string;
  fullName: string;
  edad: number;
  age?: number; // alias para compatibilidad
  location: string;
  genero: string;
  gender?: string; // alias para compatibilidad
  pesoKg: number;
  weightKg?: number; // alias para compatibilidad
  tallaCm: number;
  heightM?: number; // alias para compatibilidad
  imc: number;
  bodyMassIndex?: number; // alias para compatibilidad
  bodyMassCategory: string;
  obesidad: boolean;
  tabaquismo: boolean;
  consumoAlcohol: boolean;
  diabetes: boolean;
  antecedentesCv: boolean;
  usoMedicacion?: boolean;
  hipertension: boolean;
  tiroides?: boolean;
  acv: boolean;
  frecuenciaMin: number;
  frecuenciaMax: number;
  notificationsEnabled: boolean;
}

export interface EmergencyContactModel {
  idContacto: number;
  id?: number; // alias
  nombreCompleto: string;
  fullName?: string; // alias
  telefono: string;
  phoneNumber?: string; // alias
  relacion?: string;
  relationship?: string; // alias
}

export type AlertSeverityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ClinicalAlertModel {
  idAlerta: number;
  id?: number; // alias
  idPaciente?: number;
  title: string;
  description: string;
  timestampFormatted: string;
  severity: AlertSeverityType;
  tipoAlerta?: string;
  valorRegistrado?: string;
  explicacionShap?: string;
  atendida?: boolean;
}

export interface TelemetryPointModel {
  timeLabel: string;
  heartRateBpm: number;
}

export type DeviceConnectionStateType = 'CONNECTED' | 'DISCONNECTED' | 'SEARCHING' | 'SENSOR_ERROR';

export interface DeviceStatusModel {
  deviceName: string;
  connectionState: DeviceConnectionStateType;
  batteryPercentage: number;
  isSensorOptimal: boolean;
  signalStrength: string;
  deviceId?: string;
  isRealDevice?: boolean;
}

export interface BleScannedDeviceModel {
  id: string;
  name: string;
  rssi: number | null;
  isConnectable?: boolean;
}

export interface AuthResponseModel {
  token: string;
  tipoToken: string;
  idUsuario: number;
  correo: string;
  rol: string;
  idPaciente?: number;
  nombres?: string;
  apellidos?: string;
  dni?: string;
}
