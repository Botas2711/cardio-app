import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CustomModal, CustomModalType } from '../components/CustomModal';

export interface ModalOptions {
  title: string;
  message: string;
  type?: CustomModalType;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

interface AlertModalContextType {
  showModal: (options: ModalOptions) => void;
  hideModal: () => void;
  showSuccess: (title: string, message: string, onConfirm?: () => void) => void;
  showError: (title: string, message: string, onConfirm?: () => void) => void;
  showWarning: (title: string, message: string, onConfirm?: () => void) => void;
  showInfo: (title: string, message: string, onConfirm?: () => void) => void;
  showConfirm: (
    title: string,
    message: string,
    onConfirm: () => void,
    onCancel?: () => void,
    confirmText?: string,
    cancelText?: string
  ) => void;
}

const AlertModalContext = createContext<AlertModalContextType | undefined>(undefined);

export const AlertModalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [modalOptions, setModalOptions] = useState<ModalOptions>({
    title: '',
    message: '',
    type: 'info',
  });

  const showModal = (options: ModalOptions) => {
    setModalOptions(options);
    setModalVisible(true);
  };

  const hideModal = () => {
    setModalVisible(false);
  };

  const handleConfirm = () => {
    hideModal();
    if (modalOptions.onConfirm) {
      modalOptions.onConfirm();
    }
  };

  const handleCancel = () => {
    hideModal();
    if (modalOptions.onCancel) {
      modalOptions.onCancel();
    }
  };

  const showSuccess = (title: string, message: string, onConfirm?: () => void) => {
    showModal({
      title,
      message,
      type: 'success',
      confirmText: 'Aceptar',
      onConfirm,
    });
  };

  const showError = (title: string, message: string, onConfirm?: () => void) => {
    showModal({
      title,
      message,
      type: 'danger',
      confirmText: 'Entendido',
      onConfirm,
    });
  };

  const showWarning = (title: string, message: string, onConfirm?: () => void) => {
    showModal({
      title,
      message,
      type: 'warning',
      confirmText: 'Aceptar',
      onConfirm,
    });
  };

  const showInfo = (title: string, message: string, onConfirm?: () => void) => {
    showModal({
      title,
      message,
      type: 'info',
      confirmText: 'Aceptar',
      onConfirm,
    });
  };

  const showConfirm = (
    title: string,
    message: string,
    onConfirm: () => void,
    onCancel?: () => void,
    confirmText: string = 'Confirmar',
    cancelText: string = 'Cancelar'
  ) => {
    showModal({
      title,
      message,
      type: 'confirm',
      confirmText,
      cancelText,
      onConfirm,
      onCancel,
    });
  };

  return (
    <AlertModalContext.Provider
      value={{
        showModal,
        hideModal,
        showSuccess,
        showError,
        showWarning,
        showInfo,
        showConfirm,
      }}
    >
      {children}
      <CustomModal
        visible={modalVisible}
        title={modalOptions.title}
        message={modalOptions.message}
        type={modalOptions.type}
        confirmText={modalOptions.confirmText}
        cancelText={modalOptions.cancelText}
        onConfirm={handleConfirm}
        onCancel={modalOptions.onCancel || modalOptions.type === 'confirm' ? handleCancel : undefined}
      />
    </AlertModalContext.Provider>
  );
};

export const useCustomModal = (): AlertModalContextType => {
  const context = useContext(AlertModalContext);
  if (!context) {
    throw new Error('useCustomModal debe ser usado dentro de un AlertModalProvider');
  }
  return context;
};
