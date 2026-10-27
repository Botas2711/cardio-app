import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { useTelemetry } from '../../store/TelemetryContext';
import { useCustomModal } from '../../store/AlertModalContext';
import { ClinicalAlertModel } from '../../core/models';
import { getAlertExplanationApi } from '../../core/api/backendServices';

export const AlertsHistoryScreen: React.FC = () => {
  const navigation = useNavigation();
  const { allAlertsList, syncTelemetryWithBackend } = useTelemetry();
  const { showInfo } = useCustomModal();
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await syncTelemetryWithBackend();
    setIsRefreshing(false);
  };

  const handleAlertDetailPress = async (alertItem: ClinicalAlertModel) => {
    let shapText = '';
    if (alertItem.idAlerta) {
      try {
        const expData = await getAlertExplanationApi(alertItem.idAlerta);
        if (expData && expData.interpretacion) {
          shapText = `\n\nExplicabilidad Clínica (SHAP / ML):\n${expData.interpretacion}`;
        }
      } catch {
        // En caso no tenga registro remoto o falle la conexión
      }
    }

    if (!shapText && alertItem.explicacionShap) {
      shapText = `\n\nExplicabilidad Clínica (SHAP):\n${alertItem.explicacionShap}`;
    }

    showInfo(
      alertItem.title,
      `${alertItem.description}\n\nHora: ${alertItem.timestampFormatted}\nSeveridad: ${alertItem.severity}${shapText}`
    );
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
              No se han detectado anomalías en tus lecturas. El sistema predictivo te notificará automáticamente ante cualquier alerta clínica.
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
});
