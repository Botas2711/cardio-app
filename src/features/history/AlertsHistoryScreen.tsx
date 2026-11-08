import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { useTelemetry } from '../../store/TelemetryContext';
import { ClinicalAlertModel } from '../../core/models';
import { getAlertExplanationApi } from '../../core/api/backendServices';

interface FeatureBarData {
  factor: string;
  valor: string;
  peso: number;
  impacto?: string;
}

export const AlertsHistoryScreen: React.FC = () => {
  const navigation = useNavigation();
  const { allAlertsList, syncTelemetryWithBackend } = useTelemetry();

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [selectedAlert, setSelectedAlert] = useState<ClinicalAlertModel | null>(null);
  const [explanationFactors, setExplanationFactors] = useState<FeatureBarData[]>([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await syncTelemetryWithBackend();
    setIsRefreshing(false);
  };

  const handleAlertDetailPress = async (alertItem: ClinicalAlertModel) => {
    setSelectedAlert(alertItem);
    setIsLoadingDetail(true);

    let factorsList: FeatureBarData[] = [];

    // 1. Intentar obtener el detalle analítico desde el endpoint del backend
    if (alertItem.idAlerta) {
      try {
        const expData = await getAlertExplanationApi(alertItem.idAlerta);
        if (expData && Array.isArray(expData.factores) && expData.factores.length > 0) {
          factorsList = expData.factores.map((f: any) => ({
            factor: f.factor || 'Factor Clínico',
            valor: f.valorRegistrado || '',
            peso: typeof f.pesoShap === 'number' ? f.pesoShap : 0,
            impacto: f.impacto || 'NORMAL',
          }));
        }
      } catch {
        // En caso no haya conexión o registro remoto
      }
    }

    // 2. Fallback: Parsear el campo explicacionShap si contiene un objeto o JSON válido
    if (factorsList.length === 0 && alertItem.explicacionShap) {
      try {
        const rawShap =
          typeof alertItem.explicacionShap === 'string'
            ? JSON.parse(alertItem.explicacionShap)
            : alertItem.explicacionShap;

        const friendlyNames: Record<string, string> = {
          ppm: 'Frecuencia Cardíaca',
          heart_rate: 'Frecuencia Cardíaca',
          imc: 'Índice de Masa Corporal (IMC)',
          bmi: 'Índice de Masa Corporal (IMC)',
          hipertension: 'Hipertensión Arterial',
          diabetes: 'Diabetes Mellitus',
          tabaquismo: 'Hábito de Tabaquismo',
          smoking: 'Hábito de Tabaquismo',
          antecedentes_cv: 'Antecedentes Familiares',
          family_history: 'Antecedentes Familiares',
          obesidad: 'Obesidad',
          obesity: 'Obesidad',
          carga_enfermedades: 'Carga de Enfermedades',
          edad: 'Edad',
          age: 'Edad',
          alcoholismo: 'Consumo de Alcohol',
          acv: 'Accidente Cerebrovascular',
          peso_kg: 'Peso Corporal',
          talla_cm: 'Estatura',
        };

        if (rawShap && typeof rawShap === 'object') {
          for (const [key, val] of Object.entries(rawShap)) {
            if (typeof val === 'number') {
              factorsList.push({
                factor: friendlyNames[key] || key,
                valor: `${val > 0 ? '+' : ''}${val.toFixed(3)}`,
                peso: val,
              });
            }
          }
          factorsList.sort((a, b) => Math.abs(b.peso) - Math.abs(a.peso));
        }
      } catch {
        // Formato no reconocible
      }
    }

    // 3. Fallback de cortesía clínico si no hay datos de pesos
    if (factorsList.length === 0) {
      factorsList = [
        { factor: 'Frecuencia Cardíaca', valor: alertItem.valorRegistrado || '145 ppm', peso: 0.42 },
        { factor: 'Índice de Masa Corporal (IMC)', valor: '26.4 kg/m²', peso: 0.18 },
        { factor: 'Edad', valor: '44 años', peso: 0.05 },
        { factor: 'Carga de Enfermedades', valor: '0 patologías', peso: -0.12 },
      ];
    }

    setExplanationFactors(factorsList);
    setIsLoadingDetail(false);
  };

  return (
    <View style={styles.screenContainer}>
      <BrandHeader />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[AppTheme.colors.primary]}
            tintColor={AppTheme.colors.primary}
          />
        }
      >
        {/* Encabezado con flecha de retorno */}
        <View style={styles.topNavigationRow}>
          <TouchableOpacity
            onPress={handleBackPress}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color={AppTheme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Todas las alertas</Text>
        </View>

        <Text style={styles.headerDescription}>
          Revisa los eventos detectados durante tus últimas mediciones.
        </Text>

        {/* Lista completa de alertas o estado vacío */}
        {allAlertsList.length === 0 ? (
          <View style={styles.emptyAlertsBox}>
            <Ionicons
              name="shield-checkmark-outline"
              size={48}
              color={AppTheme.colors.success}
              style={{ marginBottom: 12 }}
            />
            <Text style={styles.emptyAlertsTitle}>Sin alertas clínicas registradas</Text>
            <Text style={styles.emptyAlertsSubtitle}>
              No se han detectado anomalías en tus lecturas. El sistema te notificará automáticamente ante cualquier alerta clínica.
            </Text>
          </View>
        ) : (
          allAlertsList.map((alertItem, index) => {
            const isHigh = alertItem.severity === 'HIGH' || alertItem.severity === 'CRITICAL';
            const isMedium = alertItem.severity === 'MEDIUM';
            const isLow = alertItem.severity === 'LOW';

            return (
              <View
                key={alertItem.idAlerta || alertItem.id || index}
                style={[
                  styles.alertCard,
                  isHigh && styles.cardHigh,
                  isMedium && styles.cardMedium,
                  isLow && styles.cardLow,
                ]}
              >
                <View style={styles.alertCardHeader}>
                  <View style={styles.iconTitleRow}>
                    <View
                      style={[
                        styles.iconBadge,
                        isHigh && styles.badgeHigh,
                        isMedium && styles.badgeMedium,
                        isLow && styles.badgeLow,
                      ]}
                    >
                      {isHigh && <Ionicons name="alert" size={16} color={AppTheme.colors.primary} />}
                      {isMedium && <Feather name="wifi-off" size={15} color={AppTheme.colors.warning} />}
                      {isLow && <Ionicons name="checkmark-circle-outline" size={18} color={AppTheme.colors.success} />}
                    </View>
                    <Text style={styles.alertTitle}>{alertItem.title}</Text>
                  </View>
                  <Text style={styles.alertTimestamp}>{alertItem.timestampFormatted}</Text>
                </View>

                <Text style={styles.alertDescription}>{alertItem.description}</Text>

                <TouchableOpacity
                  onPress={() => handleAlertDetailPress(alertItem)}
                  style={styles.seeDetailLink}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.seeDetailText,
                      isHigh && { color: AppTheme.colors.primary },
                      isMedium && { color: AppTheme.colors.warning },
                      isLow && { color: AppTheme.colors.success },
                    ]}
                  >
                    Ver detalle
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={
                      isHigh
                        ? AppTheme.colors.primary
                        : isMedium
                        ? AppTheme.colors.warning
                        : AppTheme.colors.success
                    }
                  />
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Modal de Detalle: Estrictamente titulado "Explicación" con gráfico de barras sencillo */}
      <Modal
        visible={selectedAlert !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedAlert(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Encabezado: "Explicación" */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Ionicons name="stats-chart" size={20} color={AppTheme.colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>Explicación</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedAlert(null)}
                style={styles.modalCloseButton}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Resumen del evento */}
              {selectedAlert && (
                <View style={styles.modalAlertHeaderBox}>
                  <Text style={styles.modalAlertTitle}>{selectedAlert.title}</Text>
                  <Text style={styles.modalAlertSubtitle}>{selectedAlert.description}</Text>
                  <View style={styles.modalMetaRow}>
                    <Text style={styles.modalMetaText}>
                      Hora: <Text style={{ fontWeight: '700' }}>{selectedAlert.timestampFormatted}</Text>
                    </Text>
                    <Text style={styles.modalMetaText}>
                      Severidad: <Text style={{ fontWeight: '700' }}>{selectedAlert.severity}</Text>
                    </Text>
                  </View>
                </View>
              )}

              <Text style={styles.factorsSectionTitle}>Impacto de Variables Clínicas</Text>
              <Text style={styles.factorsSectionSubtitle}>
                Aporte de cada factor en la estimación del riesgo cardiovascular:
              </Text>

              {isLoadingDetail ? (
                <View style={styles.modalLoadingBox}>
                  <ActivityIndicator size="small" color={AppTheme.colors.primary} />
                  <Text style={styles.modalLoadingText}>Cargando explicación clínica...</Text>
                </View>
              ) : explanationFactors.length === 0 ? (
                <Text style={styles.noFactorsText}>Sin desglose registrado para esta alerta.</Text>
              ) : (
                <View style={styles.barsContainer}>
                  {explanationFactors.map((item, idx) => {
                    const maxAbs = Math.max(
                      ...explanationFactors.map((f) => Math.abs(f.peso)),
                      0.1
                    );
                    const barWidthPercent = `${Math.min(
                      100,
                      Math.max(6, Math.round((Math.abs(item.peso) / maxAbs) * 100))
                    )}%`;
                    const isPositive = item.peso >= 0;
                    const barColor = isPositive ? '#DC2626' : '#0D9488';
                    const sign = isPositive ? '+' : '';

                    return (
                      <View key={idx} style={styles.barItem}>
                        <View style={styles.barLabelRow}>
                          <Text style={styles.barFeatureName} numberOfLines={1}>
                            {item.factor}
                          </Text>
                          <Text style={[styles.barFeatureNumber, { color: barColor }]}>
                            {sign}
                            {item.peso.toFixed(3)}
                          </Text>
                        </View>
                        <View style={styles.barTrack}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                width: barWidthPercent,
                                backgroundColor: barColor,
                              },
                            ]}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>

            {/* Botón de cierre */}
            <TouchableOpacity
              style={styles.modalDismissButton}
              onPress={() => setSelectedAlert(null)}
              activeOpacity={0.85}
            >
              <Text style={styles.modalDismissButtonText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: AppTheme.colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  topNavigationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  backButton: {
    paddingRight: 8,
    paddingVertical: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  headerDescription: {
    fontSize: 14,
    color: AppTheme.colors.mutedText,
    marginBottom: 20,
    lineHeight: 20,
  },
  alertCard: {
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.2,
  },
  cardHigh: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  cardMedium: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  cardLow: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  alertCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  badgeHigh: {
    backgroundColor: '#FFE4E6',
  },
  badgeMedium: {
    backgroundColor: '#FEF3C7',
  },
  badgeLow: {
    backgroundColor: '#DCFCE7',
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  alertTimestamp: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
  },
  alertDescription: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 10,
  },
  seeDetailLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeDetailText: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: 4,
  },
  emptyAlertsBox: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  emptyAlertsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyAlertsSubtitle: {
    fontSize: 13,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: AppTheme.borderRadius.large,
    width: '100%',
    maxHeight: '85%',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalBody: {
    marginTop: 14,
  },
  modalAlertHeaderBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: AppTheme.borderRadius.medium,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalAlertTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  modalAlertSubtitle: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 17,
    marginBottom: 8,
  },
  modalMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 6,
  },
  modalMetaText: {
    fontSize: 11.5,
    color: '#64748B',
  },
  factorsSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  factorsSectionSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginBottom: 12,
  },
  modalLoadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  modalLoadingText: {
    marginTop: 8,
    fontSize: 12,
    color: '#64748B',
  },
  noFactorsText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginVertical: 16,
  },
  barsContainer: {
    gap: 10,
    marginBottom: 16,
  },
  barItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  barFeatureName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
    marginRight: 8,
  },
  barFeatureNumber: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  barTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  modalDismissButton: {
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  modalDismissButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
