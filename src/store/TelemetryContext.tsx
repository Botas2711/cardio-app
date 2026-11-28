import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import {
  PatientModel,
  EmergencyContactModel,
  ClinicalAlertModel,
  DeviceStatusModel,
  DeviceConnectionStateType,
  BleScannedDeviceModel,
} from '../core/models';
import {
  DEFAULT_PATIENT_NAME,
  DEFAULT_PATIENT_AGE,
  DEFAULT_PATIENT_LOCATION,
  DEFAULT_DEVICE_NAME,
  DEFAULT_BATTERY_LEVEL,
  DEFAULT_HEART_RATE_BPM,
  DEFAULT_SPO2_PERCENTAGE,
} from '../core/constants';
import {
  loginApi,
  getMyProfileApi,
  getPatientProfileApi,
  updatePatientProfileApi,
  getEmergencyContactsApi,
  createEmergencyContactApi,
  updateEmergencyContactApi,
  deleteEmergencyContactApi,
  getLiveTelemetryApi,
  getPatientAlertsApi,
  sendTelemetryReadingApi,
} from '../core/api/backendServices';
import { setAuthToken, getAuthToken } from '../core/api/apiClient';
import { State, Subscription } from 'react-native-ble-plx';
import { BleService, HeartRateReadingEvent } from '../services/BleService';
import { saveAuthSession, loadAuthSession, clearAuthSession } from '../core/storage/authStorage';
import { playCriticalAlertSound } from '../services/soundService';

interface TelemetryContextType {
  patientProfile: PatientModel;
  emergencyContact: EmergencyContactModel | null;
  deviceStatus: DeviceStatusModel;
  currentHeartRate: number;
  currentSpo2: number;
  currentRiskPercentage: number;
  currentRiskLevel: string;
  currentShapExplanation: Record<string, any> | null;
  recentAlertsList: ClinicalAlertModel[];
  allAlertsList: ClinicalAlertModel[];
  isAuthenticated: boolean;
  isInitializingSession: boolean;
  isBackendConnected: boolean;
  isLoading: boolean;
  scannedDevicesList: BleScannedDeviceModel[];
  isScanning: boolean;
  isRealDeviceConnected: boolean;
  isNativeBleSupported: boolean;
  isBluetoothOn: boolean;
  checkBluetoothEnabled: () => Promise<boolean>;
  enableBluetooth: () => Promise<boolean>;
  startBleScan: () => Promise<boolean>;
  stopBleScan: () => void;
  connectToBleDevice: (device: BleScannedDeviceModel) => Promise<boolean>;
  disconnectDevice: () => Promise<void>;
  updatePatientProfile: (updatedData: Partial<PatientModel>) => Promise<void>;
  updateEmergencyContact: (contact: Partial<EmergencyContactModel>) => Promise<void>;
  deleteEmergencyContact: () => Promise<void>;
  setDeviceConnectionState: (newState: DeviceConnectionStateType) => void;
  loginUser: (email?: string, password?: string) => Promise<boolean>;
  logoutUser: () => void;
  syncTelemetryWithBackend: () => Promise<void>;
  refreshProfileData: () => Promise<void>;
  sendTelemetrySample: (bpm?: number, dermalContact?: boolean) => Promise<{ success: boolean; data?: any; message?: string }>;
  simulateCriticalRiskSpike: (targetBpm?: number) => Promise<void>;
}

const INITIAL_PATIENT: PatientModel = {
  idPaciente: 0,
  idUsuario: 0,
  correo: '',
  dni: '',
  nombres: '',
  apellidos: '',
  fullName: '',
  edad: 0,
  location: 'Lima',
  genero: 'MASCULINO',
  pesoKg: 70.0,
  tallaCm: 170,
  imc: 24.2,
  bodyMassCategory: 'Normal',
  obesidad: false,
  tabaquismo: false,
  consumoAlcohol: false,
  diabetes: false,
  antecedentesCv: false,
  hipertension: false,
  acv: false,
  frecuenciaMin: 60,
  frecuenciaMax: 100,
  notificationsEnabled: true,
};

const INITIAL_CONTACT: EmergencyContactModel | null = null;

const INITIAL_DEVICE_STATUS: DeviceStatusModel = {
  deviceName: '',
  connectionState: 'DISCONNECTED',
  batteryPercentage: 0,
  isSensorOptimal: false,
  signalStrength: 'Desconectado',
  isRealDevice: false,
};

const INITIAL_ALERTS: ClinicalAlertModel[] = [];

const mapBackendAlertToClinicalAlert = (alertRaw: any): ClinicalAlertModel => {
  const isHigh =
    alertRaw.tipoAlerta === 'TAQUICARDIA_CRITICA' ||
    alertRaw.tipoAlerta === 'BRADICARDIA_SEVERA' ||
    alertRaw.tipoAlerta === 'RIESGO_CARDIOVASCULAR_ALTO' ||
    alertRaw.severity === 'HIGH';

  const defaultHighTitle = 'RIESGO DETECTADO';
  const defaultStableTitle = 'RITMO CARDÍACO ESTABLE';

  const defaultHighDesc = `Lectura: ${alertRaw.valorRegistrado || 'Pico anómalo'}\nRecomendación: Toma agua y descansa unos minutos`;
  const defaultStableDesc = `Lectura: ${alertRaw.valorRegistrado || '--'}\nValores en rango estable`;

  return {
    idAlerta: alertRaw.idAlerta || alertRaw.id,
    id: alertRaw.idAlerta || alertRaw.id,
    title: isHigh ? defaultHighTitle : defaultStableTitle,
    description: alertRaw.observacionMedica || (isHigh ? defaultHighDesc : defaultStableDesc),
    timestampFormatted: alertRaw.fechaHora
      ? new Date(alertRaw.fechaHora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Reciente',
    severity: isHigh ? 'HIGH' : 'LOW',
    tipoAlerta: alertRaw.tipoAlerta,
    valorRegistrado: alertRaw.valorRegistrado,
    explicacionShap: alertRaw.explicacionShap,
  };
};

const TelemetryContext = createContext<TelemetryContextType | undefined>(undefined);

export const TelemetryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [patientProfile, setPatientProfile] = useState<PatientModel>(INITIAL_PATIENT);
  const [emergencyContact, setEmergencyContact] = useState<EmergencyContactModel | null>(INITIAL_CONTACT);
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatusModel>(INITIAL_DEVICE_STATUS);
  const [currentHeartRate, setCurrentHeartRate] = useState<number>(0);
  const [currentSpo2, setCurrentSpo2] = useState<number>(0);
  const [currentRiskPercentage, setCurrentRiskPercentage] = useState<number>(0);
  const [currentRiskLevel, setCurrentRiskLevel] = useState<string>('NORMAL');
  const [currentShapExplanation, setCurrentShapExplanation] = useState<Record<string, any> | null>(null);
  const [allAlertsList, setAllAlertsList] = useState<ClinicalAlertModel[]>(INITIAL_ALERTS);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isInitializingSession, setIsInitializingSession] = useState<boolean>(true);
  const [scannedDevicesList, setScannedDevicesList] = useState<BleScannedDeviceModel[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isRealDeviceConnected, setIsRealDeviceConnected] = useState<boolean>(false);
  const [isBluetoothOn, setIsBluetoothOn] = useState<boolean>(true);
  const lastIngestTimestampRef = useRef<number>(0);
  const isIngestInFlightRef = useRef<boolean>(false);
  const lastAnomalyIngestTimestampRef = useRef<number>(0);
  const patientProfileRef = useRef<PatientModel>(patientProfile);
  const sensorContactWatchdogRef = useRef<any>(null);
  const isAlertSoundActiveRef = useRef<boolean>(false);
  const bleService = BleService.getInstance();

  // Escuchar y sincronizar en vivo el estado del adaptador Bluetooth en el sistema operativo
  useEffect(() => {
    let stateSubscription: Subscription | null = null;

    const initializeBluetoothState = async () => {
      if (bleService.getIsNativeBleSupported()) {
        const initialStatus = await bleService.isBluetoothEnabled();
        setIsBluetoothOn(initialStatus);

        stateSubscription = bleService.onStateChange((state) => {
          setIsBluetoothOn(state === State.PoweredOn);
        });
      }
    };

    initializeBluetoothState();

    return () => {
      if (stateSubscription) {
        stateSubscription.remove();
      }
    };
  }, []);

  useEffect(() => {
    patientProfileRef.current = patientProfile;
  }, [patientProfile]);

  // Sincronización periódica de umbrales clínicos del paciente configurados desde el portal web
  useEffect(() => {
    if (!isAuthenticated || !patientProfile.idPaciente) return;
    const syncInterval = setInterval(() => {
      refreshProfileData();
    }, 8000);
    return () => clearInterval(syncInterval);
  }, [isAuthenticated, patientProfile.idPaciente]);

  // Restaurar sesión persistente de AsyncStorage al iniciar la aplicación
  useEffect(() => {
    let isMounted = true;
    const initializeStoredSession = async () => {
      try {
        console.log('[AuthStorage] Verificando sesión almacenada en AsyncStorage...');
        const stored = await loadAuthSession();
        if (stored && stored.token && isMounted) {
          console.log('[AuthStorage] Sesión activa restaurada para:', stored.email);
          setAuthToken(stored.token);
          if (stored.patientProfile) {
            setPatientProfile(stored.patientProfile);
          }
          setIsAuthenticated(true);
          setIsBackendConnected(true);
        } else {
          console.log('[AuthStorage] Sin sesión previa.');
          if (isMounted) {
            setIsAuthenticated(false);
          }
        }
      } catch (err) {
        console.warn('Aviso verificando sesión persistente:', err);
        if (isMounted) {
          setIsAuthenticated(false);
        }
      } finally {
        if (isMounted) {
          setIsInitializingSession(false);
        }
      }
    };

    initializeStoredSession();
    return () => {
      isMounted = false;
    };
  }, []);

  // Sincronizar alertas y contactos con backend cuando el usuario esté autenticado
  useEffect(() => {
    if (isAuthenticated && getAuthToken()) {
      syncTelemetryWithBackend();
    }
  }, [isAuthenticated]);

  const syncTelemetryWithBackend = async () => {
    if (!getAuthToken() || !patientProfile.idPaciente || patientProfile.idPaciente <= 0) {
      return;
    }
    try {
      if (patientProfile.idPaciente > 0) {
        // Consultar telemetría en vivo con inferencia FastAPI y SHAP
        try {
          const liveData = await getLiveTelemetryApi(patientProfile.idPaciente);
          if (liveData) {
            if (liveData.pulsoPpm && liveData.pulsoPpm > 0) {
              setCurrentHeartRate(liveData.pulsoPpm);
            }
            if (liveData.nivelRiesgo) {
              setCurrentRiskLevel(liveData.nivelRiesgo);
            }
            if (liveData.scoreRiesgo !== undefined && liveData.scoreRiesgo !== null) {
              setCurrentRiskPercentage(Math.round(Number(liveData.scoreRiesgo) * 100));
            }
            if (liveData.explicacionShap) {
              try {
                const parsed = typeof liveData.explicacionShap === 'string'
                  ? JSON.parse(liveData.explicacionShap)
                  : liveData.explicacionShap;
                setCurrentShapExplanation(parsed);
              } catch (e) {}
            }
          }
        } catch {}

        // Consultar alertas del paciente y mapearlas
        const alertsData = await getPatientAlertsApi(patientProfile.idPaciente);
        if (Array.isArray(alertsData) && alertsData.length > 0) {
          const mappedAlerts: ClinicalAlertModel[] = alertsData.map(mapBackendAlertToClinicalAlert);
          setAllAlertsList(mappedAlerts);
        } else {
          setAllAlertsList([]);
        }

        // Consultar contacto de auxilio si no está cargado
        if (!emergencyContact) {
          try {
            const contacts = await getEmergencyContactsApi(patientProfile.idPaciente);
            if (Array.isArray(contacts) && contacts.length > 0) {
              setEmergencyContact(contacts[0]);
            } else {
              setEmergencyContact(null);
            }
          } catch {}
        }
      }
    } catch (error) {
      console.log('Backend no disponible para sincronización inicial de alertas.');
    }
  };

  const loginUser = async (email?: string, password?: string): Promise<boolean> => {
    setIsLoading(true);
    const targetEmail = (email || '').trim().toLowerCase();
    const targetPassword = password || '';

    // Si se inicia sesión con una cuenta diferente a la previa, limpiar almacenamiento local
    try {
      const previousSession = await loadAuthSession();
      if (previousSession && previousSession.email.toLowerCase() !== targetEmail) {
        console.log('[Auth] Nueva cuenta detectada diferente a la previa. Limpiando datos de sesión anteriores...');
        await clearAuthSession();
        setAllAlertsList([]);
        setEmergencyContact(null);
        setCurrentHeartRate(0);
        setCurrentSpo2(0);
        setCurrentRiskPercentage(0);
        setCurrentRiskLevel('NORMAL');
        setCurrentShapExplanation(null);
        setPatientProfile(INITIAL_PATIENT);
      }
    } catch (cleanErr) {
      console.warn('Aviso verificando sesión previa:', cleanErr);
    }

    let activeToken = 'jwt_offline_' + Date.now();
    let currentProfile: PatientModel = { ...INITIAL_PATIENT, correo: targetEmail };

    try {
      const authRes = await loginApi(targetEmail, targetPassword);
      if (authRes?.token) {
        activeToken = authRes.token;
        setAuthToken(authRes.token);
      }
      setIsBackendConnected(true);

      const patientId = authRes?.idPaciente || 0;
      if (patientId > 0) {
        try {
          let fullPatientData: any = null;
          try {
            fullPatientData = await getMyProfileApi();
          } catch {
            fullPatientData = await getPatientProfileApi(patientId);
          }

          if (fullPatientData) {
            const bmiVal = fullPatientData.imc || 25.0;
            let bmiCategory = 'Normal';
            if (bmiVal >= 25 && bmiVal < 30) bmiCategory = 'Sobrepeso';
            else if (bmiVal >= 30) bmiCategory = 'Obesidad';

            const nom = fullPatientData.nombres || authRes?.nombres || '';
            const ape = fullPatientData.apellidos || authRes?.apellidos || '';

            currentProfile = {
              ...INITIAL_PATIENT,
              idPaciente: fullPatientData.idPaciente || patientId,
              idUsuario: fullPatientData.idUsuario || authRes?.idUsuario || 0,
              correo: fullPatientData.correo || targetEmail,
              dni: fullPatientData.dni || authRes?.dni || '',
              nombres: nom,
              apellidos: ape,
              fullName: `${nom} ${ape}`.trim(),
              edad: fullPatientData.edad || 0,
              genero: fullPatientData.genero || 'MASCULINO',
              pesoKg: fullPatientData.pesoKg ? Number(fullPatientData.pesoKg) : 70.0,
              tallaCm: fullPatientData.tallaCm || 170,
              imc: Number(bmiVal.toFixed(1)),
              bodyMassCategory: bmiCategory,
              obesidad: Boolean(fullPatientData.obesidad),
              tabaquismo: Boolean(fullPatientData.tabaquismo),
              consumoAlcohol: Boolean(fullPatientData.consumoAlcohol),
              diabetes: Boolean(fullPatientData.diabetes),
              antecedentesCv: Boolean(fullPatientData.antecedentesCv),
              usoMedicacion: Boolean(fullPatientData.usoMedicacion),
              hipertension: Boolean(fullPatientData.hipertension),
              tiroides: Boolean(fullPatientData.tiroides),
              acv: Boolean(fullPatientData.acv),
              frecuenciaMin: fullPatientData.frecuenciaMin || 60,
              frecuenciaMax: fullPatientData.frecuenciaMax || 100,
              notificationsEnabled: true,
            };
            setPatientProfile(currentProfile);
          }
        } catch (err) {
          console.log('Error al cargar perfil tras login:', err);
        }

        // Cargar contacto de auxilio desde Spring Boot
        try {
          const contacts = await getEmergencyContactsApi(patientId);
          if (Array.isArray(contacts) && contacts.length > 0) {
            setEmergencyContact(contacts[0]);
          } else {
            setEmergencyContact(null);
          }
        } catch (err) {
          console.log('Error al cargar contactos tras login:', err);
        }
      }
    } catch (error) {
      console.log('Error al conectar con backend durante login:', error);
      setAuthToken(activeToken);
    }

    // SIEMPRE guardar la sesión persistente en AsyncStorage
    console.log('[AuthStorage] Guardando sesión persistente para:', targetEmail);
    await saveAuthSession({
      token: activeToken,
      email: targetEmail,
      patientProfile: currentProfile,
    });

    setIsAuthenticated(true);
    await syncTelemetryWithBackend();
    setIsLoading(false);
    return true;
  };

  const logoutUser = async () => {
    await clearAuthSession();
    setAuthToken(null);
    setIsAuthenticated(false);
    setIsBackendConnected(false);
    setCurrentHeartRate(0);
    setCurrentSpo2(0);
    setCurrentRiskPercentage(0);
    setCurrentRiskLevel('NORMAL');
    setCurrentShapExplanation(null);
    setAllAlertsList([]);
    setEmergencyContact(null);
    setPatientProfile(INITIAL_PATIENT);
    if (bleService) {
      await bleService.disconnectCurrentDevice();
    }
    setDeviceStatus(INITIAL_DEVICE_STATUS);
  };

  const updatePatientProfile = async (updatedData: Partial<PatientModel>) => {
    let nextProfile: PatientModel = { ...patientProfile };

    // Actualizar estado local primero
    setPatientProfile((prev) => {
      const newWeight = updatedData.pesoKg ?? prev.pesoKg;
      const newHeightCm = updatedData.tallaCm ?? prev.tallaCm;
      const heightM = newHeightCm / 100.0;
      const calculatedBmi = Number((newWeight / (heightM * heightM)).toFixed(1));
      let bmiCategory = 'Normal';
      if (calculatedBmi >= 25 && calculatedBmi < 30) bmiCategory = 'Sobrepeso';
      else if (calculatedBmi >= 30) bmiCategory = 'Obesidad';

      const mergedNames = updatedData.fullName ? updatedData.fullName.split(' ') : [];
      const nombres = updatedData.nombres ?? (mergedNames[0] || prev.nombres);
      const apellidos = updatedData.apellidos ?? (mergedNames.slice(1).join(' ') || prev.apellidos);

      nextProfile = {
        ...prev,
        ...updatedData,
        nombres,
        apellidos,
        fullName: updatedData.fullName ?? `${nombres} ${apellidos}`,
        pesoKg: newWeight,
        tallaCm: newHeightCm,
        imc: calculatedBmi,
        bodyMassCategory: bmiCategory,
      };
      return nextProfile;
    });

    // Guardar en AsyncStorage para mantener persistencia tras reiniciar la app
    try {
      const stored = await loadAuthSession();
      if (stored) {
        await saveAuthSession({
          ...stored,
          patientProfile: {
            ...stored.patientProfile,
            ...updatedData,
          },
        });
      }
    } catch (saveErr) {
      console.warn('Error guardando perfil actualizado localmente:', saveErr);
    }

    const mergedNames = updatedData.fullName ? updatedData.fullName.trim().split(' ') : [];
    const targetNombres = updatedData.nombres || (mergedNames[0] || patientProfile.nombres || 'Agustín');
    const targetApellidos = updatedData.apellidos || (mergedNames.slice(1).join(' ') || patientProfile.apellidos || 'Aguilar');
    const targetGenero = (updatedData.genero || patientProfile.genero || 'MASCULINO').toUpperCase();

    // Sincronizar con Spring Boot si hay backend disponible
    try {
      await updatePatientProfileApi(patientProfile.idPaciente, {
        nombres: targetNombres,
        apellidos: targetApellidos,
        fechaNacimiento: '1968-04-15',
        genero: targetGenero,
        pesoKg: updatedData.pesoKg || patientProfile.pesoKg,
        tallaCm: updatedData.tallaCm || patientProfile.tallaCm,
        diabetes: updatedData.diabetes !== undefined ? updatedData.diabetes : patientProfile.diabetes,
        antecedentesCv: updatedData.antecedentesCv !== undefined ? updatedData.antecedentesCv : patientProfile.antecedentesCv,
        tabaquismo: updatedData.tabaquismo !== undefined ? updatedData.tabaquismo : patientProfile.tabaquismo,
        obesidad: updatedData.obesidad !== undefined ? updatedData.obesidad : patientProfile.obesidad,
        consumoAlcohol: updatedData.consumoAlcohol !== undefined ? updatedData.consumoAlcohol : patientProfile.consumoAlcohol,
        usoMedicacion: updatedData.usoMedicacion !== undefined ? updatedData.usoMedicacion : patientProfile.usoMedicacion,
        hipertension: updatedData.hipertension !== undefined ? updatedData.hipertension : patientProfile.hipertension,
        tiroides: updatedData.tiroides !== undefined ? updatedData.tiroides : patientProfile.tiroides,
        acv: updatedData.acv !== undefined ? updatedData.acv : patientProfile.acv,
      });
      setIsBackendConnected(true);
    } catch (err) {
      console.log('No se pudo sincronizar perfil con el backend:', err);
    }
  };

  const updateEmergencyContact = async (contactData: Partial<EmergencyContactModel>) => {
    const updatedContact: EmergencyContactModel = {
      idContacto: emergencyContact?.idContacto || 1,
      nombreCompleto: contactData.nombreCompleto || emergencyContact?.nombreCompleto || 'Elvis Larico',
      telefono: contactData.telefono || emergencyContact?.telefono || '987654321',
      relacion: contactData.relacion || 'Contacto de auxilio',
    };
    setEmergencyContact(updatedContact);

    try {
      if (emergencyContact?.idContacto) {
        await updateEmergencyContactApi(patientProfile.idPaciente, emergencyContact.idContacto, {
          nombreCompleto: updatedContact.nombreCompleto,
          telefono: updatedContact.telefono,
          relacion: updatedContact.relacion,
        });
      } else {
        const created = await createEmergencyContactApi(patientProfile.idPaciente, {
          nombreCompleto: updatedContact.nombreCompleto,
          telefono: updatedContact.telefono,
          relacion: updatedContact.relacion,
        });
        if (created) {
          setEmergencyContact(created);
        }
      }
      setIsBackendConnected(true);
    } catch (err) {
      console.log('No se pudo guardar contacto en backend:', err);
    }
  };

  const deleteEmergencyContact = async () => {
    const currentId = emergencyContact?.idContacto;
    setEmergencyContact(null);

    if (currentId) {
      try {
        await deleteEmergencyContactApi(patientProfile.idPaciente, currentId);
        setIsBackendConnected(true);
      } catch (err) {
        console.log('No se pudo eliminar contacto en backend:', err);
      }
    }
  };

  const setDeviceConnectionState = (newState: DeviceConnectionStateType) => {
    setDeviceStatus((prev) => ({
      ...prev,
      connectionState: newState,
      isSensorOptimal: newState === 'CONNECTED',
    }));
  };

  const checkBluetoothEnabled = async (): Promise<boolean> => {
    const isEnabled = await bleService.isBluetoothEnabled();
    setIsBluetoothOn(isEnabled);
    return isEnabled;
  };

  const enableBluetooth = async (): Promise<boolean> => {
    const isSuccess = await bleService.enableBluetooth();
    const currentStatus = await bleService.isBluetoothEnabled();
    setIsBluetoothOn(currentStatus);
    return isSuccess || currentStatus;
  };

  const startBleScan = async (): Promise<boolean> => {
    if (!bleService.getIsNativeBleSupported()) {
      return false;
    }

    const isEnabled = await bleService.isBluetoothEnabled();
    setIsBluetoothOn(isEnabled);
    if (!isEnabled) {
      setIsScanning(false);
      return false;
    }

    setIsScanning(true);
    setScannedDevicesList([]);

    await bleService.startScanning(
      (scannedDevice: BleScannedDeviceModel) => {
        setScannedDevicesList((prevList) => {
          const existingIndex = prevList.findIndex((item) => item.id === scannedDevice.id);
          if (existingIndex >= 0) {
            const updated = [...prevList];
            updated[existingIndex] = scannedDevice;
            return updated;
          }
          return [...prevList, scannedDevice];
        });
      },
      (error) => {
        console.warn('Error durante el escaneo BLE:', error);
        setIsScanning(false);
      }
    );
    return true;
  };

  const stopBleScan = () => {
    bleService.stopScanning();
    setIsScanning(false);
  };

  const connectToBleDevice = async (device: BleScannedDeviceModel): Promise<boolean> => {
    setIsLoading(true);
    stopBleScan();

    try {
      const result = await bleService.connectToDevice(device.id, () => {
        console.log('[Telemetry BLE] Desconexión detectada.');
        if (sensorContactWatchdogRef.current) {
          clearTimeout(sensorContactWatchdogRef.current);
          sensorContactWatchdogRef.current = null;
        }
        setDeviceStatus((prev) => ({
          ...prev,
          connectionState: 'DISCONNECTED',
          isSensorOptimal: false,
          signalStrength: 'Desconectado',
        }));
        setIsRealDeviceConnected(false);
        setCurrentHeartRate(0);
        setCurrentSpo2(0);
        setCurrentRiskLevel('NORMAL');
        setCurrentRiskPercentage(0);
        setCurrentShapExplanation(null);
        isAlertSoundActiveRef.current = false;

        // Notificar inmediatamente al backend para que el portal web actualice a "Desconectado" en tiempo real
        const targetPatientId = patientProfileRef.current?.idPaciente;
        if (targetPatientId && targetPatientId > 0) {
          sendTelemetryReadingApi(targetPatientId, 0, false, 'Desconectado', 0, 0)
            .catch((err) => console.log('Aviso notificando desconexión BLE al backend:', err));
        }
      });

      setDeviceStatus({
        deviceName: result.deviceName || device.name,
        connectionState: 'CONNECTED',
        batteryPercentage: result.batteryPercentage || 100,
        isSensorOptimal: currentHeartRate > 0,
        signalStrength: 'Fuerte',
        deviceId: device.id,
        isRealDevice: true,
      });
      setIsRealDeviceConnected(true);

      // Reportar al backend que el dispositivo inteligente se ha conectado si ya hay pulso registrado
      if (currentHeartRate > 0 && patientProfile.idPaciente && patientProfile.idPaciente > 0) {
        sendTelemetryReadingApi(
          patientProfile.idPaciente,
          currentHeartRate,
          true,
          device.name || result.deviceName || 'Smartwatch',
          result.batteryPercentage || 100,
          currentSpo2 > 0 ? currentSpo2 : 98
        )
          .then(() => {
            console.log('[Telemetry BLE] Conexión inicial reportada a Spring Boot.');
            setIsBackendConnected(true);
          })
          .catch((err) => console.log('Aviso enviando reporte de conexión inicial:', err));
      }

      // Iniciar monitor de ritmo cardíaco continuo vía GATT
      await bleService.monitorHeartRate((reading: HeartRateReadingEvent) => {
        const hasValidContact = reading.dermalContact && reading.pulsePpm > 0;

        if (sensorContactWatchdogRef.current) {
          clearTimeout(sensorContactWatchdogRef.current);
          sensorContactWatchdogRef.current = null;
        }

        if (hasValidContact) {
          setCurrentHeartRate(reading.pulsePpm);

          if (reading.spo2Percentage && reading.spo2Percentage > 0) {
            setCurrentSpo2(reading.spo2Percentage);
          }

          setDeviceStatus((prev) => ({
            ...prev,
            isSensorOptimal: true,
            connectionState: 'CONNECTED',
          }));

          // Watchdog: si pasan 3.5 segundos sin ningún paquete GATT, el sensor se retiró de la piel
          sensorContactWatchdogRef.current = setTimeout(() => {
            console.log('[Telemetry BLE Context] Watchdog activado: Sensor retirado de la piel.');
            setCurrentHeartRate(0);
            setCurrentSpo2(0);
            setDeviceStatus((prev) => ({
              ...prev,
              isSensorOptimal: false,
              connectionState: 'SENSOR_ERROR',
            }));
          }, 3500);
        } else {
          setCurrentHeartRate(0);
          setCurrentSpo2(0);

          setDeviceStatus((prev) => ({
            ...prev,
            isSensorOptimal: false,
            connectionState: 'SENSOR_ERROR',
          }));
        }

        const now = Date.now();
        const activeProfile = patientProfileRef.current;
        const minThresh = activeProfile.frecuenciaMin ?? 60;
        const maxThresh = activeProfile.frecuenciaMax ?? 100;
        const esAnomalo = reading.pulsePpm > 0 && (reading.pulsePpm < minThresh || reading.pulsePpm > maxThresh);

        // Emitir sonido y vibración solo UNA VEZ al inicio del episodio crítico (evita bucles repetitivos)
        if (esAnomalo) {
          if (!isAlertSoundActiveRef.current) {
            playCriticalAlertSound(activeProfile.notificationsEnabled);
            isAlertSoundActiveRef.current = true;
          }
        } else if (currentRiskLevel !== 'CRITICO' && currentRiskPercentage < 75) {
          // Rearma el disparador solo cuando el pulso y el modelo de riesgo están en rangos normales
          isAlertSoundActiveRef.current = false;
        }

        const tiempoTranscurrido = now - lastIngestTimestampRef.current;
        const tiempoDesdeUltimoAnomalo = now - lastAnomalyIngestTimestampRef.current;
        const targetPatientId = patientProfile.idPaciente;
        if (!targetPatientId || targetPatientId <= 0) {
          return;
        }
        const currentSpo2Val =
          reading.spo2Percentage && reading.spo2Percentage > 0
            ? reading.spo2Percentage
            : currentSpo2 > 0
            ? currentSpo2
            : undefined;

        // Ingestar al backend de Spring Boot: cada 3 segundos si el ritmo es normal, o espaciado al menos 2.5s si es anómalo y sin peticiones concurrentes en vuelo (evita duplicar alertas por ráfagas BLE)
        const debeIngestar =
          reading.pulsePpm > 0 &&
          !isIngestInFlightRef.current &&
          (tiempoTranscurrido >= 3000 || (esAnomalo && tiempoDesdeUltimoAnomalo >= 2500));

        if (debeIngestar) {
          isIngestInFlightRef.current = true;
          lastIngestTimestampRef.current = now;
          if (esAnomalo) {
            lastAnomalyIngestTimestampRef.current = now;
          }

          sendTelemetryReadingApi(
            targetPatientId,
            reading.pulsePpm,
            reading.dermalContact,
            device.name,
            result.batteryPercentage,
            currentSpo2Val
          )
            .then((ingestRes) => {
              console.log(`[Telemetry Ingest] -> PPM: ${reading.pulsePpm} | SpO2: ${currentSpo2Val}% | Guardado en PostgreSQL`);
              setIsBackendConnected(true);
              let detectedRiskPct = 0;
              if (ingestRes?.nivelRiesgo) {
                setCurrentRiskLevel(ingestRes.nivelRiesgo);
              }
              if (ingestRes?.scoreRiesgo !== undefined && ingestRes?.scoreRiesgo !== null) {
                detectedRiskPct = Math.round(Number(ingestRes.scoreRiesgo) * 100);
                setCurrentRiskPercentage(detectedRiskPct);
              }
              if (ingestRes?.explicacionShap) {
                try {
                  const parsed = typeof ingestRes.explicacionShap === 'string'
                    ? JSON.parse(ingestRes.explicacionShap)
                    : ingestRes.explicacionShap;
                  setCurrentShapExplanation(parsed);
                } catch (e) {}
              }

              // El sonido de alerta también se dispara si el modelo Voting Ensemble detecta riesgo crítico
              const isModelCritical = ingestRes?.nivelRiesgo === 'CRITICO' || detectedRiskPct >= 75;
              if (isModelCritical || esAnomalo) {
                if (!isAlertSoundActiveRef.current) {
                  playCriticalAlertSound(activeProfile.notificationsEnabled);
                  isAlertSoundActiveRef.current = true;
                }
                // Sincronizar de inmediato la lista de alertas para reflejarla en la pestaña Alertas
                getPatientAlertsApi(targetPatientId)
                  .then((alerts) => {
                    if (Array.isArray(alerts) && alerts.length > 0) {
                      setAllAlertsList(alerts.map(mapBackendAlertToClinicalAlert));
                    }
                  })
                  .catch(() => {});
              } else {
                isAlertSoundActiveRef.current = false;
              }
            })
            .catch((ingestErr) => console.log('Error streaming telemetría BLE al backend:', ingestErr))
            .finally(() => {
              isIngestInFlightRef.current = false;
            });
        }
      });

      setIsLoading(false);
      return true;
    } catch (error) {
      console.error('Error al conectar con dispositivo BLE real:', error);
      setIsRealDeviceConnected(false);
      setDeviceStatus({
        deviceName: '',
        connectionState: 'DISCONNECTED',
        batteryPercentage: 0,
        isSensorOptimal: false,
        signalStrength: 'Desconectado',
        isRealDevice: false,
      });
      setIsLoading(false);
      throw error;
    }
  };

  const disconnectDevice = async (): Promise<void> => {
    if (sensorContactWatchdogRef.current) {
      clearTimeout(sensorContactWatchdogRef.current);
      sensorContactWatchdogRef.current = null;
    }
    try {
      await bleService.disconnectCurrentDevice();
    } catch {
      // Ignorar
    }
    setDeviceStatus((prev) => ({
      ...prev,
      connectionState: 'DISCONNECTED',
      isSensorOptimal: false,
      signalStrength: 'Desconectado',
    }));
    setIsRealDeviceConnected(false);
    setCurrentHeartRate(0);
    setCurrentSpo2(0);
    setCurrentRiskLevel('NORMAL');
    setCurrentRiskPercentage(0);
    setCurrentShapExplanation(null);
    isAlertSoundActiveRef.current = false;

    // Notificar inmediatamente al backend para que el frontend web cambie a "Desconectado" al instante
    const targetPatientId = patientProfileRef.current?.idPaciente;
    if (targetPatientId && targetPatientId > 0) {
      sendTelemetryReadingApi(targetPatientId, 0, false, 'Desconectado', 0, 0)
        .catch((err) => console.log('Aviso notificando desconexión al backend:', err));
    }
  };

  const refreshProfileData = async (): Promise<void> => {
    if (!patientProfile.idPaciente) return;
    try {
      const fullPatientData = await getPatientProfileApi(patientProfile.idPaciente);
      if (fullPatientData) {
        const bmiVal = fullPatientData.imc || 25.9;
        let bmiCategory = 'Normal';
        if (bmiVal >= 25 && bmiVal < 30) bmiCategory = 'Sobrepeso';
        else if (bmiVal >= 30) bmiCategory = 'Obesidad';

        setPatientProfile((prev) => ({
          ...prev,
          idPaciente: fullPatientData.idPaciente,
          idUsuario: fullPatientData.idUsuario,
          correo: fullPatientData.correo,
          dni: fullPatientData.dni,
          nombres: fullPatientData.nombres,
          apellidos: fullPatientData.apellidos,
          fullName: `${fullPatientData.nombres} ${fullPatientData.apellidos}`,
          edad: fullPatientData.edad || 58,
          genero: fullPatientData.genero,
          pesoKg: Number(fullPatientData.pesoKg) || prev.pesoKg,
          tallaCm: fullPatientData.tallaCm || prev.tallaCm,
          imc: Number(bmiVal.toFixed(1)),
          bodyMassCategory: bmiCategory,
          obesidad: Boolean(fullPatientData.obesidad),
          tabaquismo: Boolean(fullPatientData.tabaquismo),
          consumoAlcohol: Boolean(fullPatientData.consumoAlcohol),
          diabetes: Boolean(fullPatientData.diabetes),
          antecedentesCv: Boolean(fullPatientData.antecedentesCv),
          usoMedicacion: Boolean(fullPatientData.usoMedicacion),
          hipertension: Boolean(fullPatientData.hipertension),
          tiroides: Boolean(fullPatientData.tiroides),
          acv: Boolean(fullPatientData.acv),
          frecuenciaMin: fullPatientData.frecuenciaMin || 60,
          frecuenciaMax: fullPatientData.frecuenciaMax || 100,
        }));
        setIsBackendConnected(true);
      }
    } catch (error) {
      console.log('Error refreshing profile data:', error);
    }
  };

  const sendTelemetrySample = async (
    bpm?: number,
    dermalContact: boolean = true
  ): Promise<{ success: boolean; data?: any; message?: string }> => {
    const pulseValue = bpm || currentHeartRate || 76;
    const deviceNameToSend =
      deviceStatus.deviceName &&
      deviceStatus.deviceName.trim().length > 0 &&
      deviceStatus.deviceName !== 'Desconectado'
        ? deviceStatus.deviceName
        : 'Huawei Band (Simulado)';
    const batteryToSend =
      deviceStatus.batteryPercentage && deviceStatus.batteryPercentage > 0
        ? deviceStatus.batteryPercentage
        : 95;
    const spo2ToSend = currentSpo2 && currentSpo2 > 0 ? currentSpo2 : 98;

    const targetPatientId = patientProfile.idPaciente;
    if (!targetPatientId || targetPatientId <= 0) {
      return {
        success: false,
        message: 'No hay paciente autenticado para enviar telemetría.',
      };
    }

    try {
      const result = await sendTelemetryReadingApi(
        targetPatientId,
        pulseValue,
        dermalContact,
        deviceNameToSend,
        batteryToSend,
        spo2ToSend
      );

      setCurrentHeartRate(pulseValue);
      if (currentSpo2 <= 0) {
        setCurrentSpo2(spo2ToSend);
      }
      setIsBackendConnected(true);

      if (result?.nivelRiesgo) {
        setCurrentRiskLevel(result.nivelRiesgo);
      }
      if (result?.scoreRiesgo !== undefined && result?.scoreRiesgo !== null) {
        setCurrentRiskPercentage(Math.round(Number(result.scoreRiesgo) * 100));
      }
      if (result?.explicacionShap) {
        try {
          const parsed = typeof result.explicacionShap === 'string'
            ? JSON.parse(result.explicacionShap)
            : result.explicacionShap;
          setCurrentShapExplanation(parsed);
        } catch (e) {}
      }

      // Reproducir sonido si la lectura es crítica (por pulso o por modelo Voting Ensemble)
      const minThresh = patientProfile.frecuenciaMin ?? 60;
      const maxThresh = patientProfile.frecuenciaMax ?? 100;
      const isCriticalModel = result?.nivelRiesgo === 'CRITICO' || (result?.scoreRiesgo && Number(result.scoreRiesgo) >= 0.75);
      const isCriticalPulse = pulseValue >= 135 || pulseValue > maxThresh || pulseValue < minThresh;

      if (isCriticalModel || isCriticalPulse) {
        if (!isAlertSoundActiveRef.current) {
          playCriticalAlertSound(patientProfile.notificationsEnabled);
          isAlertSoundActiveRef.current = true;
        }
      } else {
        isAlertSoundActiveRef.current = false;
      }

      // Sincronizar alertas si el backend generó una alerta clínica inmediata
      const alerts = await getPatientAlertsApi(targetPatientId);
      if (Array.isArray(alerts) && alerts.length > 0) {
        const mappedAlerts: ClinicalAlertModel[] = alerts.map(mapBackendAlertToClinicalAlert);
        setAllAlertsList(mappedAlerts);
      }

      return {
        success: true,
        data: result,
        message: `Muestra de ${pulseValue} BPM enviada y almacenada en PostgreSQL exitosamente.`,
      };
    } catch (err: any) {
      console.log('Error enviando telemetría al backend:', err);
      return {
        success: false,
        message: err?.message || 'Error de conexión con el servidor Spring Boot.',
      };
    }
  };

  // Simulación de pico anómalo para verificar sonido, vibración y visualización del modelo predictivo
  const simulateCriticalRiskSpike = async (targetBpm: number = 148): Promise<void> => {
    setCurrentHeartRate(targetBpm);
    setCurrentRiskPercentage(89);

    // Reproducir alerta auditiva y vibración según preferencias de notificación
    playCriticalAlertSound(patientProfile.notificationsEnabled);

    const timestampFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const simulatedAlert: ClinicalAlertModel = {
      idAlerta: Date.now(),
      id: Date.now(),
      title: 'RIESGO DETECTADO',
      description: `Lectura: ${targetBpm} PPM\nRecomendación: Toma agua y descansa unos minutos`,
      timestampFormatted,
      severity: 'HIGH',
      tipoAlerta: 'TAQUICARDIA_CRITICA',
      valorRegistrado: `${targetBpm} PPM`,
      explicacionShap: 'El modelo predictivo Voting Ensemble detectó un incremento anómalo del ritmo cardíaco asociado a antecedentes cardiovasculares.',
    };

    // Agregar a la lista de alertas (al inicio)
    setAllAlertsList((prev) => [simulatedAlert, ...prev]);

    // Enviar al backend para persistencia en base de datos
    try {
      const targetPatientId = patientProfile.idPaciente;
      if (targetPatientId && targetPatientId > 0) {
        await sendTelemetryReadingApi(
          targetPatientId,
          targetBpm,
          true,
          'Huawei Band (Simulación)',
          90,
          96
        );
      }
    } catch (err) {
      console.log('Aviso enviando muestra simulada al backend:', err);
    }
  };

  const recentAlertsList = allAlertsList.slice(0, 2);

  return (
    <TelemetryContext.Provider
      value={{
        patientProfile,
        emergencyContact,
        deviceStatus,
        currentHeartRate,
        currentSpo2,
        currentRiskPercentage,
        currentRiskLevel,
        currentShapExplanation,
        recentAlertsList,
        allAlertsList,
        isAuthenticated,
        isInitializingSession,
        isBackendConnected,
        isLoading,
        scannedDevicesList,
        isScanning,
        isRealDeviceConnected,
        isNativeBleSupported: bleService.getIsNativeBleSupported(),
        isBluetoothOn,
        checkBluetoothEnabled,
        enableBluetooth,
        startBleScan,
        stopBleScan,
        connectToBleDevice,
        disconnectDevice,
        updatePatientProfile,
        updateEmergencyContact,
        deleteEmergencyContact,
        setDeviceConnectionState,
        loginUser,
        logoutUser,
        syncTelemetryWithBackend,
        refreshProfileData,
        sendTelemetrySample,
        simulateCriticalRiskSpike,
      }}
    >
      {children}
    </TelemetryContext.Provider>
  );
};

export const useTelemetry = (): TelemetryContextType => {
  const context = useContext(TelemetryContext);
  if (!context) {
    throw new Error('useTelemetry must be used within a TelemetryProvider');
  }
  return context;
};
