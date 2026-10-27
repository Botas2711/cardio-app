import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { AppTheme } from '../../core/theme';
import { BrandHeader } from '../../components/BrandHeader';
import { useTelemetry } from '../../store/TelemetryContext';
import { useCustomModal } from '../../store/AlertModalContext';

export const EditContactScreen: React.FC = () => {
  const navigation = useNavigation();
  const { emergencyContact, updateEmergencyContact, deleteEmergencyContact } = useTelemetry();
  const { showWarning, showSuccess, showConfirm } = useCustomModal();

  const [nameInput, setNameInput] = useState<string>(emergencyContact?.nombreCompleto || emergencyContact?.fullName || '');
  const [phoneInput, setPhoneInput] = useState<string>(emergencyContact?.telefono || emergencyContact?.phoneNumber || '');

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleSaveContactPress = async () => {
    if (!nameInput.trim() || !phoneInput.trim()) {
      showWarning('Datos incompletos', 'Por favor ingresa el nombre y teléfono del contacto.');
      return;
    }

    if (phoneInput.trim().length !== 9) {
      showWarning('Teléfono inválido', 'El número celular de auxilio debe contener exactamente 9 dígitos.');
      return;
    }

    await updateEmergencyContact({
      idContacto: emergencyContact?.idContacto || 1,
      nombreCompleto: nameInput.trim(),
      telefono: phoneInput.trim(),
      fullName: nameInput.trim(),
      phoneNumber: phoneInput.trim(),
      relacion: 'Contacto de auxilio',
    });

    showSuccess(
      'Contacto Guardado',
      'Contacto de auxilio guardado y sincronizado con el servidor exitosamente.',
      () => navigation.goBack()
    );
  };

  const handleDeleteContactPress = () => {
    showConfirm(
      'Eliminar contacto',
      '¿Estás seguro de que deseas eliminar a tu contacto de auxilio?',
      async () => {
        await deleteEmergencyContact();
        navigation.goBack();
      },
      undefined,
      'Eliminar',
      'Cancelar'
    );
  };

  return (
    <View style={styles.screenContainer}>
      <BrandHeader />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Encabezado con flecha de retorno */}
        <View style={styles.topNavigationRow}>
          <TouchableOpacity
            onPress={handleBackPress}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color={AppTheme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Editar Contacto</Text>
        </View>

        {/* Tarjeta Informativa Rosa */}
        <View style={styles.infoBannerCard}>
          <View style={styles.heartCircleBadge}>
            <Ionicons name="heart" size={20} color={AppTheme.colors.primary} />
          </View>
          <View style={styles.infoBannerTextCol}>
            <Text style={styles.infoBannerTitle}>Contacto de confianza</Text>
            <Text style={styles.infoBannerSubtitle}>
              Recibirá una notificación si necesitas asistencia.
            </Text>
          </View>
        </View>

        {/* Input Nombre */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>Nombre</Text>
          <TextInput
            style={styles.textInput}
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="Nombre del contacto"
            placeholderTextColor={AppTheme.colors.mutedText}
          />
        </View>

        {/* Input Número */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>Número</Text>
          <View style={styles.phoneInputRow}>
            <TextInput
              style={[styles.textInput, { flex: 1 }]}
              value={phoneInput}
              onChangeText={setPhoneInput}
              keyboardType="phone-pad"
              placeholder="987654321"
              placeholderTextColor={AppTheme.colors.mutedText}
            />
            <Ionicons name="call-outline" size={20} color="#64748B" />
          </View>
        </View>

        {/* Botón Guardar */}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveContactPress}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.saveButtonText}>Guardar</Text>
        </TouchableOpacity>

        {/* Botón Eliminar */}
        {emergencyContact && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDeleteContactPress}
            activeOpacity={0.7}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color={AppTheme.colors.primary}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.deleteButtonText}>Eliminar</Text>
          </TouchableOpacity>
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
    marginBottom: 20,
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
  infoBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FFE4E6',
  },
  heartCircleBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  infoBannerTextCol: {
    flex: 1,
  },
  infoBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 2,
  },
  infoBannerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  inputCard: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  textInput: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
    padding: 0,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 14,
    marginTop: 16,
    marginBottom: 16,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.primary,
  },
});
