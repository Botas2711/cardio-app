import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../core/navigation/types';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { HeartRateChart } from '../../components/HeartRateChart';
import { useTelemetry } from '../../store/TelemetryContext';
import { getBlockTelemetryApi, getResumen24hApi } from '../../core/api/backendServices';

type HistoryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

type TimeSlotType = 'MANANA' | 'TARDE' | 'NOCHE' | 'TODO';

const SLOT_TITLE_MAP: Record<TimeSlotType, string> = {
  MANANA: 'Turno Mañana',
  TARDE: 'Turno Tarde',
  NOCHE: 'Turno Noche',
  TODO: 'Todo el día',
};

const TIME_LABELS_MAP: Record<TimeSlotType, string[]> = {
  MANANA: ['06:00', '08:00', '10:00', '12:00'],
  TARDE: ['12:00', '15:00', '18:00'],
  NOCHE: ['18:00', '21:00', '00:00'],
  TODO: ['08:00', '12:00', '16:00', '20:00'],
};

const isCurrentDay = (fechaHoraStr?: string): boolean => {
  if (!fechaHoraStr) {
    return false;
  }
  const itemDate = new Date(fechaHoraStr);
  if (isNaN(itemDate.getTime())) {
    return false;
  }
  const today = new Date();
  return (
    itemDate.getFullYear() === today.getFullYear() &&
    itemDate.getMonth() === today.getMonth() &&
    itemDate.getDate() === today.getDate()
  );
};

export const HistoryScreen: React.FC = () => {
  const navigation = useNavigation<HistoryScreenNavigationProp>();
  const { patientProfile, recentAlertsList, syncTelemetryWithBackend } = useTelemetry();
  const [selectedSlot, setSelectedSlot] = useState<TimeSlotType>('TODO');
  const [livePoints, setLivePoints] = useState<number[] | null>(null);
  const [liveAverageBpm, setLiveAverageBpm] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchSlotDataFromBackend = async (slot: TimeSlotType) => {
    const targetPatientId = patientProfile.idPaciente;
    if (!targetPatientId || targetPatientId <= 0) {
      setLivePoints([]);
      setLiveAverageBpm(null);
      return;
    }
    try {
      // 1. Obtener siempre el resumen de las últimas 24 horas del paciente
      const resumen = await getResumen24hApi(targetPatientId);
      const puntos24h: any[] = Array.isArray(resumen?.puntos)
        ? resumen.puntos
        : Array.isArray(resumen?.puntosGrafico)
        ? resumen.puntosGrafico
        : [];

      // Filtrar estrictamente para incluir únicamente registros pertenecientes al día actual
      const puntosDelDiaActual = puntos24h.filter((item: any) => isCurrentDay(item?.fechaHora));

      if (slot === 'TODO') {
        if (puntosDelDiaActual.length > 0) {
          const points = puntosDelDiaActual
            .map((item: any) => Number(item.pulsoPpm))
            .filter((pulse: number) => !isNaN(pulse) && pulse > 0);

          if (points.length > 0) {
            setLivePoints(points);
            const calculatedAvg = Math.round(
              points.reduce((accumulator: number, currentVal: number) => accumulator + currentVal, 0) / points.length
            );
            setLiveAverageBpm(calculatedAvg);
            return;
          }
        }
      } else {
        // Consultar primero el endpoint de bloque horario del backend para la fecha actual
        const targetBloque = slot === 'MANANA' ? 'MANANA' : slot;
        let bloqueReadings: any[] = [];

        try {
          const todayIsoDate = new Date().toISOString().split('T')[0];
          const bloqueData = await getBlockTelemetryApi(targetPatientId, targetBloque, todayIsoDate);
          const rawLecturas = bloqueData?.lecturas || bloqueData?.registros;
          if (Array.isArray(rawLecturas) && rawLecturas.length > 0) {
            // Filtrar únicamente lecturas que coincidan con el día actual
            bloqueReadings = rawLecturas.filter((item: any) => isCurrentDay(item?.fechaHora));
          }
        } catch (bloqueErr) {
          console.log('[HistoryScreen] Aviso en consulta de bloque horario:', bloqueErr);
        }

        // Si el bloque horario del backend no retornó registros, filtrar puntosDelDiaActual por hora local del dispositivo
        if (bloqueReadings.length === 0 && puntosDelDiaActual.length > 0) {
          bloqueReadings = puntosDelDiaActual.filter((item: any) => {
            if (!item?.fechaHora) return false;
            const hour = new Date(item.fechaHora).getHours();
            if (slot === 'MANANA') return hour >= 6 && hour < 12;
            if (slot === 'TARDE') return hour >= 12 && hour < 18;
            if (slot === 'NOCHE') return hour >= 18 || hour < 6;
            return true;
          });
        }

        if (bloqueReadings.length > 0) {
          const points = bloqueReadings
            .map((item: any) => Number(item.pulsoPpm))
            .filter((pulse: number) => !isNaN(pulse) && pulse > 0);

          if (points.length > 0) {
            setLivePoints(points);
            const calculatedAvg = Math.round(
              points.reduce((accumulator: number, currentVal: number) => accumulator + currentVal, 0) / points.length
            );
            setLiveAverageBpm(calculatedAvg);
            return;
          }
        }
      }

      setLivePoints([]);
      setLiveAverageBpm(null);
    } catch (err) {
      console.log('[HistoryScreen] Error al cargar historial desde el backend:', err);
      setLivePoints([]);
      setLiveAverageBpm(null);
    }
  };

  // Actualización periódica en segundo plano cada 4 segundos para reflejar pulsaciones en vivo
  useEffect(() => {
    fetchSlotDataFromBackend(selectedSlot);
    const intervalId = setInterval(() => {
      fetchSlotDataFromBackend(selectedSlot);
    }, 4000);
    return () => clearInterval(intervalId);
  }, [selectedSlot]);

  const handleSelectSlot = (slot: TimeSlotType) => {
    setSelectedSlot(slot);
    fetchSlotDataFromBackend(slot);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await syncTelemetryWithBackend();
    await fetchSlotDataFromBackend(selectedSlot);
    setIsRefreshing(false);
  };

  const handleSeeAllAlertsPress = () => {
    navigation.navigate('AlertsHistory');
  };

  const currentPoints = livePoints || [];
  const currentAverage = liveAverageBpm;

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
        {/* Título de Pantalla con Icono */}
        <View style={styles.titleRow}>
          <Ionicons name="calendar-outline" size={24} color={AppTheme.colors.primary} />
          <Text style={styles.pageTitle}>Historial</Text>
        </View>

        {/* Selector de Momentos del día */}
        <Text style={styles.sectionSubtitle}>Momentos del día</Text>
        <View style={styles.segmentedContainer}>
          <TouchableOpacity
            style={[
              styles.segmentButton,
              selectedSlot === 'MANANA' && styles.segmentButtonActive,
            ]}
            onPress={() => handleSelectSlot('MANANA')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentButtonText,
                selectedSlot === 'MANANA' && styles.segmentButtonTextActive,
              ]}
            >
              Mañana
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentButton,
              selectedSlot === 'TARDE' && styles.segmentButtonActive,
            ]}
            onPress={() => handleSelectSlot('TARDE')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentButtonText,
                selectedSlot === 'TARDE' && styles.segmentButtonTextActive,
              ]}
            >
              Tarde
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentButton,
              selectedSlot === 'NOCHE' && styles.segmentButtonActive,
            ]}
            onPress={() => handleSelectSlot('NOCHE')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentButtonText,
                selectedSlot === 'NOCHE' && styles.segmentButtonTextActive,
              ]}
            >
              Noche
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentButton,
              selectedSlot === 'TODO' && styles.segmentButtonActive,
            ]}
            onPress={() => handleSelectSlot('TODO')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentButtonText,
                selectedSlot === 'TODO' && styles.segmentButtonTextActive,
              ]}
            >
              Todo
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tarjeta de Gráfica del Historial */}
        <View style={styles.chartCard}>
          <View style={styles.chartCardHeader}>
            <View>
              <Text style={styles.chartTitle}>{SLOT_TITLE_MAP[selectedSlot]}</Text>
              <Text style={styles.chartSubtitle}>Frecuencia cardiaca</Text>
            </View>
            <Text style={styles.averageBpmText}>
              {currentAverage ? `Prom: ${currentAverage} BPM` : 'Sin registros'}
            </Text>
          </View>

          {/* Curva SVG o estado sin registros */}
          {currentPoints.length >= 1 ? (
            <>
              <HeartRateChart
                key={`${selectedSlot}-${currentPoints.length}`}
                dataPoints={currentPoints}
                height={130}
                showDot={false}
              />

              {/* Ejes de horas */}
              <View style={styles.timeLabelsRow}>
                {TIME_LABELS_MAP[selectedSlot].map((timeLabel, index) => (
                  <Text key={index} style={styles.timeLabelText}>
                    {timeLabel}
                  </Text>
                ))}
              </View>
            </>
          ) : (
            <View style={styles.emptyHistoryBox}>
              <Ionicons name="stats-chart-outline" size={38} color="#CBD5E1" style={{ marginBottom: 6 }} />
              <Text style={styles.emptyHistoryTitle}>Sin mediciones para este turno</Text>
              <Text style={styles.emptyHistorySubtitle}>
                Las lecturas de tu smartwatch se sincronizarán aquí automáticamente.
              </Text>
            </View>
          )}
        </View>

        {/* Sección de Alertas */}
        <View style={styles.alertsHeaderRow}>
          <Text style={styles.alertsTitle}>Alertas</Text>
          <TouchableOpacity
            onPress={handleSeeAllAlertsPress}
            style={styles.seeMoreLink}
            activeOpacity={0.7}
          >
            <Text style={styles.seeMoreText}>Ver más</Text>
            <Ionicons name="chevron-forward" size={14} color={AppTheme.colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Listado de Alertas Resumidas */}
        {recentAlertsList.length === 0 ? (
          <View style={styles.emptyAlertsCard}>
            <Ionicons name="shield-checkmark-outline" size={24} color={AppTheme.colors.success} style={{ marginRight: 10 }} />
            <Text style={styles.emptyAlertsCardText}>Sin alertas registradas. Actividad normal.</Text>
          </View>
        ) : (
          recentAlertsList.map((alert, index) => {
            const isHighAlert = alert.severity === 'HIGH' || alert.severity === 'CRITICAL';
            return (
              <TouchableOpacity
                key={alert.idAlerta || alert.id || index}
                style={[
                  styles.alertCard,
                  isHighAlert ? styles.alertCardHigh : styles.alertCardStable,
                ]}
                onPress={handleSeeAllAlertsPress}
                activeOpacity={0.85}
              >
                <View style={styles.alertCardTop}>
                  <View style={styles.alertIconAndTitle}>
                    <View
                      style={[
                        styles.alertBadgeIcon,
                        isHighAlert ? styles.badgeHigh : styles.badgeStable,
                      ]}
                    >
                      <Ionicons
                        name={isHighAlert ? 'alert-circle-outline' : 'checkmark'}
                        size={18}
                        color={isHighAlert ? AppTheme.colors.alert : AppTheme.colors.success}
                      />
                    </View>
                    <Text style={styles.alertTitleText}>{alert.title}</Text>
                  </View>
                  <Text style={styles.alertTimestamp}>{alert.timestampFormatted}</Text>
                </View>
                <Text style={styles.alertDescriptionText}>{alert.description}</Text>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginLeft: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 10,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: AppTheme.borderRadius.medium,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentButtonActive: {
    backgroundColor: AppTheme.colors.primary,
  },
  segmentButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  chartCard: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  chartCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  chartSubtitle: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    marginTop: 2,
  },
  averageBpmText: {
    fontSize: 18,
    fontWeight: '700',
    color: AppTheme.colors.primary,
  },
  timeLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginTop: 8,
  },
  timeLabelText: {
    fontSize: 11,
    color: AppTheme.colors.mutedText,
  },
  alertsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  alertsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  seeMoreLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeMoreText: {
    fontSize: 13,
    fontWeight: '600',
    color: AppTheme.colors.primary,
    marginRight: 2,
  },
  alertCard: {
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.2,
  },
  alertCardHigh: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  alertCardStable: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  alertCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertIconAndTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alertBadgeIcon: {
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
  badgeStable: {
    backgroundColor: '#DCFCE7',
  },
  alertTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  alertTimestamp: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
  },
  alertDescriptionText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  emptyHistoryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: AppTheme.borderRadius.medium,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  emptyHistoryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 4,
  },
  emptyHistorySubtitle: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
  },
  emptyAlertsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  emptyAlertsCardText: {
    fontSize: 13,
    color: '#15803D',
    fontWeight: '600',
  },
});
