import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, Feather } from '@expo/vector-icons';
import { RootStackParamList } from '../../core/navigation/types';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { useTelemetry } from '../../store/TelemetryContext';
import { useCustomModal } from '../../store/AlertModalContext';

type ProfileScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const {
    patientProfile,
    emergencyContact,
    logoutUser,
    updatePatientProfile,
    refreshProfileData,
  } = useTelemetry();
  const { showConfirm } = useCustomModal();

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [notificationsActive, setNotificationsActive] = useState<boolean>(
    patientProfile.notificationsEnabled
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshProfileData();
    setIsRefreshing(false);
  };

  const handleToggleNotifications = (value: boolean) => {
    setNotificationsActive(value);
    updatePatientProfile({ notificationsEnabled: value });
  };

  const handleEditPersonalDataPress = () => {
    navigation.navigate('PersonalData');
  };

  const handleEditContactPress = () => {
    navigation.navigate('EditContact');
  };

  const handleLogoutPress = () => {
    showConfirm(
      'Cerrar sesión',
      '¿Deseas cerrar tu sesión actual de PonteCorazonPe?',
      async () => {
        await logoutUser();
      },
      undefined,
      'Cerrar sesión',
      'Cancelar'
    );
  };

  // Obtener iniciales del nombre
  const patientInitials = (patientProfile.fullName || 'Usuario')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || 'U';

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
          <Ionicons name="person-outline" size={24} color={AppTheme.colors.primary} />
          <Text style={styles.pageTitle}>Perfil</Text>
        </View>

        {/* Tarjeta de Paciente */}
        <View style={styles.patientCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitialsText}>{patientInitials}</Text>
          </View>

          <View style={styles.patientInfoCol}>
            <Text style={styles.patientNameText}>{patientProfile.fullName}</Text>
            <Text style={styles.patientDetailsText}>
              {patientProfile.edad || 58} años | DNI: {patientProfile.dni || '14567892'}
            </Text>
            <Text style={styles.patientEmailText}>
              {patientProfile.correo || 'agustin.aguilar@gmail.com'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.editPencilButton}
            onPress={handleEditPersonalDataPress}
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={16} color={AppTheme.colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Sección Contactos */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Contactos</Text>
          <TouchableOpacity onPress={handleEditContactPress} activeOpacity={0.7}>
            <Text style={styles.sectionActionLink}>
              {emergencyContact ? 'Editar' : 'Agregar'}
            </Text>
          </TouchableOpacity>
        </View>

        {emergencyContact ? (
          <TouchableOpacity
            style={styles.contactCard}
            onPress={handleEditContactPress}
            activeOpacity={0.8}
          >
            <View style={styles.contactAvatarBadge}>
              <Ionicons name="person-outline" size={20} color={AppTheme.colors.primary} />
            </View>
            <View>
              <Text style={styles.contactNameText}>
                {emergencyContact.nombreCompleto || emergencyContact.fullName}
              </Text>
              <Text style={styles.contactPhoneText}>
                {emergencyContact.telefono || emergencyContact.phoneNumber}
              </Text>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyContactCard}
            onPress={handleEditContactPress}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyContactText}>+ Agregar contacto de auxilio</Text>
          </TouchableOpacity>
        )}

        {/* Sección Preferencias */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Preferencias</Text>
        </View>

        <View style={styles.preferenceCard}>
          <View style={styles.preferenceLeft}>
            <Ionicons name="notifications-outline" size={22} color={AppTheme.colors.text} />
            <View style={styles.preferenceTextsCol}>
              <Text style={styles.preferenceTitleText}>Notificaciones</Text>
              <Text style={styles.preferenceSubtitleText}>Sonido y alerta</Text>
            </View>
          </View>

          <Switch
            value={notificationsActive}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: '#E2E8F0', true: '#22C55E' }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Botón Cerrar Sesión */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogoutPress}
          activeOpacity={0.8}
        >
          <Feather name="log-out" size={18} color={AppTheme.colors.primary} style={{ marginRight: 8 }} />
          <Text style={styles.logoutButtonText}>Cerrar sesión</Text>
        </TouchableOpacity>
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
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: AppTheme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarInitialsText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  patientInfoCol: {
    flex: 1,
  },
  patientNameText: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 2,
  },
  patientDetailsText: {
    fontSize: 13,
    color: AppTheme.colors.mutedText,
  },
  patientEmailText: {
    fontSize: 12,
    color: AppTheme.colors.primary,
    marginTop: 2,
    fontWeight: '500',
  },
  editPencilButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: AppTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  sectionActionLink: {
    fontSize: 14,
    fontWeight: '600',
    color: AppTheme.colors.primary,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  emptyContactCard: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  emptyContactText: {
    color: AppTheme.colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  contactAvatarBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AppTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  contactNameText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 2,
  },
  contactPhoneText: {
    fontSize: 13,
    color: AppTheme.colors.mutedText,
  },
  preferenceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  preferenceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceTextsCol: {
    marginLeft: 12,
  },
  preferenceTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  preferenceSubtitleText: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F2',
    borderWidth: 1.5,
    borderColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 14,
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.primary,
  },
});
