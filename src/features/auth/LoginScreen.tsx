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
import { HeartPulseIcon } from '../../components/BrandHeader';
import { useTelemetry } from '../../store/TelemetryContext';
import { useCustomModal } from '../../store/AlertModalContext';

type LoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;

interface LoginScreenProps {
  navigation: LoginScreenNavigationProp;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const { loginUser } = useTelemetry();
  const { showWarning, showError } = useCustomModal();
  const [emailInput, setEmailInput] = useState<string>('agustin.aguilar@gmail.com');
  const [passwordInput, setPasswordInput] = useState<string>('12345678');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleLoginPress = async () => {
    if (!emailInput.trim() || !passwordInput.trim()) {
      showWarning('Datos requeridos', 'Por favor completa tu correo y contraseña.');
      return;
    }
    setIsSubmitting(true);
    try {
      await loginUser(emailInput.trim(), passwordInput.trim());
      setIsSubmitting(false);
    } catch (err: any) {
      setIsSubmitting(false);
      showError('Error al iniciar sesión', err?.message || 'Verifica tus credenciales de acceso.');
    }
  };

  const handleForgotPasswordPress = () => {
    navigation.navigate('ForgotPassword');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screenContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardContainer}>
          <View style={styles.logoWrapper}>
            <HeartPulseIcon size={56} color={AppTheme.colors.primary} />
          </View>

          <Text style={styles.appTitle}>PonteCorazonPe</Text>
          <Text style={styles.sloganText}>“Cuidando tu corazón a cada latido”</Text>
          <Text style={styles.instructionText}>Inicia sesión para continuar</Text>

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

          {/* Campo Contraseña */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Contraseña</Text>
            <View style={styles.inputFieldContainer}>
              <TextInput
                style={styles.textInput}
                value={passwordInput}
                onChangeText={setPasswordInput}
                placeholder="Ingresa tu contraseña"
                placeholderTextColor={AppTheme.colors.mutedText}
                secureTextEntry
              />
              <Ionicons name="lock-closed" size={20} color={AppTheme.colors.primary} />
            </View>
          </View>

          {/* Botón Iniciar Sesión */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleLoginPress}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Iniciar sesión</Text>
            )}
          </TouchableOpacity>

          {/* Enlace Olvidaste tu contraseña */}
          <TouchableOpacity
            style={styles.forgotPasswordButton}
            onPress={handleForgotPasswordPress}
            activeOpacity={0.7}
          >
            <Text style={styles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>
        </View>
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
  },
  cardContainer: {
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
  },
  logoWrapper: {
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: AppTheme.colors.primary,
    marginBottom: 6,
  },
  sloganText: {
    fontSize: 14,
    color: AppTheme.colors.text,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 15,
    fontWeight: '600',
    color: AppTheme.colors.primary,
    marginBottom: 24,
  },
  inputGroup: {
    width: '100%',
    marginBottom: 16,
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
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 18,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  forgotPasswordButton: {
    paddingVertical: 6,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '600',
    color: AppTheme.colors.text,
  },
});
