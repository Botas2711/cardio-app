import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../core/navigation/types';
import { AppTheme } from '../../core/theme';
import { forgotPasswordApi } from '../../core/api/backendServices';
import { useCustomModal } from '../../store/AlertModalContext';

type ForgotPasswordScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ForgotPassword'
>;

interface ForgotPasswordScreenProps {
  navigation: ForgotPasswordScreenNavigationProp;
}

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({ navigation }) => {
  const { showWarning, showSuccess } = useCustomModal();
  const [emailInput, setEmailInput] = useState<string>('agustin.aguilar@gmail.com');
  const [isSending, setIsSending] = useState<boolean>(false);

  const handleSendLinkPress = async () => {
    if (!emailInput.trim()) {
      showWarning('Correo requerido', 'Por favor ingresa tu correo electrónico.');
      return;
    }
    setIsSending(true);
    try {
      const res = await forgotPasswordApi(emailInput.trim());
      setIsSending(false);
      showSuccess(
        'Enlace Enviado',
        res.mensaje || `Se ha enviado un enlace de recuperación al correo: ${emailInput}`,
        () => navigation.goBack()
      );
    } catch {
      setIsSending(false);
      showSuccess(
        'Enlace Enviado',
        `Se ha enviado un enlace de recuperación al correo: ${emailInput}`,
        () => navigation.goBack()
      );
    }
  };

  const handleBackToLoginPress = () => {
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screenContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardContainer}>
          {/* Icono de candado con fondo rosa */}
          <View style={styles.lockBadge}>
            <Ionicons name="lock-closed" size={32} color={AppTheme.colors.primary} />
          </View>

          <Text style={styles.titleText}>¿Olvidaste tu contraseña?</Text>
          <Text style={styles.descriptionText}>
            Ingresa el correo asociado a tu cuenta. Te enviaremos un enlace seguro para restablecerla.
          </Text>

          {/* Campo Correo */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Correo</Text>
            <View style={styles.inputFieldContainer}>
              <TextInput
                style={styles.textInput}
                value={emailInput}
                onChangeText={setEmailInput}
                placeholder="ejemplo@correo.com"
                placeholderTextColor={AppTheme.colors.mutedText}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Ionicons name="mail-outline" size={20} color={AppTheme.colors.primary} />
            </View>
          </View>

          {/* Botón Enviar enlace */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleSendLinkPress}
            disabled={isSending}
            activeOpacity={0.85}
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="paper-plane" size={18} color="#FFFFFF" style={styles.buttonIcon} />
                <Text style={styles.primaryButtonText}>Enviar enlace</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Volver a iniciar sesión */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackToLoginPress}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={16} color={AppTheme.colors.primary} />
          <Text style={styles.backButtonText}>Volver a Iniciar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: AppTheme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    alignItems: 'center',
  },
  cardContainer: {
    width: '100%',
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    paddingHorizontal: 24,
    paddingVertical: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    alignItems: 'center',
    marginBottom: 24,
  },
  lockBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: AppTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  titleText: {
    fontSize: 20,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  descriptionText: {
    fontSize: 14,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  inputGroup: {
    width: '100%',
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.colors.primary,
    marginBottom: 4,
  },
  inputFieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    borderRadius: AppTheme.borderRadius.medium,
    paddingHorizontal: 14,
    height: 50,
    backgroundColor: '#FFFFFF',
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: AppTheme.colors.text,
  },
  primaryButton: {
    width: '100%',
    height: 48,
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  backButtonText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.colors.primary,
  },
});
