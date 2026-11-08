import { requestApi, setAuthToken } from './apiClient';
import {
  AuthResponseModel,
  PatientModel,
  EmergencyContactModel,
  ClinicalAlertModel,
} from '../models';

export const loginApi = async (correo: string, password: string): Promise<AuthResponseModel> => {
  const response = await requestApi<AuthResponseModel>('/api/auth/login', 'POST', {
    body: { correo, password },
  });
  if (response.token) {
    setAuthToken(response.token);
  }
  return response;
};

export const forgotPasswordApi = async (correo: string): Promise<{ exitoso: boolean; mensaje: string }> => {
  return requestApi<{ exitoso: boolean; mensaje: string }>('/api/auth/recuperar-clave', 'POST', {
    body: { correo },
  });
};

export const getPatientProfileApi = async (idPaciente: number): Promise<any> => {
  return requestApi<any>(`/api/pacientes/${idPaciente}`, 'GET');
};

export const getMyProfileApi = async (): Promise<any> => {
  return requestApi<any>('/api/pacientes/mi-perfil', 'GET');
};

export const updatePatientProfileApi = async (idPaciente: number, data: any): Promise<any> => {
  return requestApi<any>(`/api/pacientes/${idPaciente}`, 'PUT', {
    body: data,
  });
};

export const getEmergencyContactsApi = async (idPaciente: number): Promise<EmergencyContactModel[]> => {
  return requestApi<EmergencyContactModel[]>(`/api/pacientes/${idPaciente}/contactos`, 'GET');
};

export const createEmergencyContactApi = async (
  idPaciente: number,
  data: { nombreCompleto: string; telefono: string; relacion?: string }
): Promise<EmergencyContactModel> => {
  return requestApi<EmergencyContactModel>(`/api/pacientes/${idPaciente}/contactos`, 'POST', {
    body: data,
  });
};

export const updateEmergencyContactApi = async (
  idPaciente: number,
  idContacto: number,
  data: { nombreCompleto: string; telefono: string; relacion?: string }
): Promise<EmergencyContactModel> => {
  return requestApi<EmergencyContactModel>(`/api/pacientes/${idPaciente}/contactos/${idContacto}`, 'PUT', {
    body: data,
  });
};

export const deleteEmergencyContactApi = async (idPaciente: number, idContacto: number): Promise<any> => {
  return requestApi<any>(`/api/pacientes/${idPaciente}/contactos/${idContacto}`, 'DELETE');
};

export const getLiveTelemetryApi = async (idPaciente: number): Promise<any> => {
  return requestApi<any>(`/api/telemetria/paciente/${idPaciente}/en-vivo`, 'GET');
};

export const getResumen24hApi = async (idPaciente: number): Promise<any> => {
  return requestApi<any>(`/api/telemetria/paciente/${idPaciente}/resumen-24h`, 'GET');
};

export const getBlockTelemetryApi = async (
  idPaciente: number,
  bloque: string,
  fecha?: string
): Promise<any> => {
  const queryFecha = fecha ? `&fecha=${encodeURIComponent(fecha)}` : '';
  return requestApi<any>(
    `/api/telemetria/paciente/${idPaciente}/bloque-horario?bloque=${encodeURIComponent(bloque)}${queryFecha}`,
    'GET'
  );
};

export const getPatientAlertsApi = async (idPaciente: number): Promise<any[]> => {
  return requestApi<any[]>(`/api/alertas/paciente/${idPaciente}`, 'GET');
};

export const getAlertExplanationApi = async (idAlerta: number): Promise<any> => {
  return requestApi<any>(`/api/alertas/${idAlerta}/explicacion`, 'GET');
};

export const sendTelemetryReadingApi = async (
  idPaciente: number,
  pulsoPpm: number,
  contactoDermal: boolean = true,
  dispositivoNombre?: string,
  bateriaPorcentaje?: number,
  spo2Porcentaje?: number
): Promise<any> => {
  return requestApi<any>('/api/telemetria/ingesta', 'POST', {
    body: {
      idPaciente,
      pulsoPpm,
      contactoDermal,
      artefactoRuido: false,
      dispositivoNombre,
      bateriaPorcentaje,
      spo2Porcentaje,
    },
  });
};
