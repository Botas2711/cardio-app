import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from '../core/theme';

export type CustomModalType = 'success' | 'danger' | 'warning' | 'info' | 'confirm';

export interface CustomModalProps {
  visible: boolean;
  title: string;
  message: string;
  type?: CustomModalType;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export const CustomModal: React.FC<CustomModalProps> = ({
  visible,
  title,
  message,
  type = 'info',
  confirmText = 'Aceptar',
  cancelText = 'Cancelar',
  onConfirm,
  onCancel,
}) => {
  const getBadgeConfig = () => {
    switch (type) {
      case 'success':
        return {
          iconName: 'checkmark-circle' as const,
          iconColor: AppTheme.colors.success,
          badgeBg: '#DCFCE7',
          confirmBtnBg: AppTheme.colors.success,
        };
      case 'danger':
        return {
          iconName: 'alert-circle' as const,
          iconColor: AppTheme.colors.alert,
          badgeBg: '#FEE2E2',
          confirmBtnBg: AppTheme.colors.alert,
        };
      case 'warning':
        return {
          iconName: 'warning' as const,
          iconColor: '#D97706',
          badgeBg: '#FEF3C7',
          confirmBtnBg: '#D97706',
        };
      case 'confirm':
        return {
          iconName: 'help-circle' as const,
          iconColor: AppTheme.colors.primary,
          badgeBg: AppTheme.colors.primaryLight,
          confirmBtnBg: AppTheme.colors.primary,
        };
      case 'info':
      default:
        return {
          iconName: 'information-circle' as const,
          iconColor: AppTheme.colors.primary,
          badgeBg: AppTheme.colors.primaryLight,
          confirmBtnBg: AppTheme.colors.primary,
        };
    }
  };

  const badgeConfig = getBadgeConfig();
  const showCancelButton = Boolean(onCancel) || type === 'confirm';

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCancel || onConfirm}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Badge Icono Temático */}
          <View style={[styles.iconBadge, { backgroundColor: badgeConfig.badgeBg }]}>
            <Ionicons
              name={badgeConfig.iconName}
              size={36}
              color={badgeConfig.iconColor}
            />
          </View>

          {/* Título y Mensaje */}
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>

          {/* Botones de Acción */}
          <View style={styles.buttonsContainer}>
            {showCancelButton && (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onCancel}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>{cancelText}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.confirmButton,
                { backgroundColor: badgeConfig.confirmBtnBg },
                !showCancelButton && styles.fullWidthButton,
              ]}
              onPress={onConfirm}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmButtonText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const screenWidth = Dimensions.get('window').width;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: Math.min(screenWidth - 48, 380),
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: AppTheme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 14,
    color: AppTheme.colors.mutedText,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  buttonsContainer: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'center',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  confirmButton: {
    flex: 1,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  fullWidthButton: {
    flex: 0,
    width: '100%',
  },
});
