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

export const PersonalDataScreen: React.FC = () => {
  const navigation = useNavigation();
  const { patientProfile, updatePatientProfile } = useTelemetry();
  const { showSuccess } = useCustomModal();

  const initialHeightM = patientProfile.tallaCm ? patientProfile.tallaCm / 100.0 : 1.62;
  const [fullNameInput, setFullNameInput] = useState<string>(patientProfile.fullName || 'Agustín Aguilar');
  const [ageInput, setAgeInput] = useState<string>(String(patientProfile.edad || 58));
  const [genderInput, setGenderInput] = useState<string>(patientProfile.genero || 'MASCULINO');
  const [weightInput, setWeightInput] = useState<string>(String(patientProfile.pesoKg || 82.0));
  const [heightInput, setHeightInput] = useState<string>(String(initialHeightM));

  // Cálculo en tiempo real del IMC
  const parsedWeight = parseFloat(weightInput) || (patientProfile.pesoKg || 82.0);
  const rawHeight = parseFloat(heightInput) || initialHeightM;
  const parsedHeightM = rawHeight > 3 ? rawHeight / 100.0 : rawHeight;
  const calculatedBmi = Number((parsedWeight / (parsedHeightM * parsedHeightM)).toFixed(1));

  let bmiLabel = 'Normal';
  if (calculatedBmi >= 25 && calculatedBmi < 30) {
    bmiLabel = 'Sobrepeso';
  } else if (calculatedBmi >= 30) {
    bmiLabel = 'Obesidad';
  }

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleGenderTogglePress = () => {
    setGenderInput((prevGender) => (prevGender.toUpperCase() === 'MASCULINO' ? 'FEMENINO' : 'MASCULINO'));
  };

  const handleSavePress = async () => {
    const tallaCm = Math.round(parsedHeightM * 100);
    await updatePatientProfile({
      fullName: fullNameInput.trim(),
      edad: parseInt(ageInput, 10) || patientProfile.edad,
      age: parseInt(ageInput, 10) || patientProfile.edad,
      genero: genderInput,
      gender: genderInput,
      pesoKg: parsedWeight,
      weightKg: parsedWeight,
      tallaCm,
      heightM: parsedHeightM,
    });

    showSuccess(
      'Datos Actualizados',
      'Tus datos personales han sido actualizados y sincronizados con el servidor exitosamente.',
      () => navigation.goBack()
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
          <Text style={styles.headerTitle}>Datos Personales</Text>
        </View>

        <Text style={styles.headerDescription}>
          Mantén tus datos actualizados para obtener mediciones más precisas.
        </Text>

        {/* Input Nombre */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>Nombre</Text>
          <TextInput
            style={styles.textInput}
            value={fullNameInput}
            onChangeText={setFullNameInput}
            placeholder="Nombre completo"
            placeholderTextColor={AppTheme.colors.mutedText}
          />
        </View>

        {/* Fila: Edad y Sexo */}
        <View style={styles.inputsRow}>
          <View style={[styles.inputCard, styles.halfCard]}>
            <Text style={styles.inputLabel}>Edad</Text>
            <View style={styles.rowField}>
              <TextInput
                style={[styles.textInput, { flex: 1 }]}
                value={ageInput}
                onChangeText={setAgeInput}
                keyboardType="numeric"
                placeholder="58"
              />
              <Text style={styles.suffixText}>años</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.inputCard, styles.halfCard]}
            onPress={handleGenderTogglePress}
            activeOpacity={0.8}
          >
            <Text style={styles.inputLabel}>Sexo</Text>
            <View style={styles.rowField}>
              <Text style={styles.dropdownValueText}>{genderInput}</Text>
              <Ionicons name="chevron-down" size={18} color="#64748B" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Fila: Peso y Talla */}
        <View style={styles.inputsRow}>
          <View style={[styles.inputCard, styles.halfCard]}>
            <Text style={styles.inputLabel}>Peso</Text>
            <View style={styles.rowField}>
              <TextInput
                style={[styles.textInput, { flex: 1 }]}
                value={weightInput}
                onChangeText={setWeightInput}
                keyboardType="decimal-pad"
                placeholder="78"
              />
              <Text style={styles.suffixText}>kg</Text>
            </View>
          </View>

          <View style={[styles.inputCard, styles.halfCard]}>
            <Text style={styles.inputLabel}>Talla</Text>
            <View style={styles.rowField}>
              <TextInput
                style={[styles.textInput, { flex: 1 }]}
                value={heightInput}
                onChangeText={setHeightInput}
                keyboardType="decimal-pad"
                placeholder="1.74"
              />
              <Text style={styles.suffixText}>m</Text>
            </View>
          </View>
        </View>

        {/* Campo Informativo Bloqueado: IMC */}
        <View style={styles.informativeCard}>
          <View style={styles.informativeTextsCol}>
            <Text style={styles.informativeLabel}>Campo informativo</Text>
            <Text style={styles.informativeValueText}>
              IMC: {calculatedBmi} ({bmiLabel})
            </Text>
          </View>
          <Ionicons name="lock-closed-outline" size={20} color="#94A3B8" />
        </View>

        {/* Botón Guardar */}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSavePress}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.saveButtonText}>Guardar</Text>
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
  inputCard: {
    backgroundColor: AppTheme.colors.card,
    borderRadius: AppTheme.borderRadius.large,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
  },
  inputsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfCard: {
    flex: 0.485,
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
  rowField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suffixText: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.colors.text,
    marginLeft: 4,
  },
  dropdownValueText: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.colors.text,
  },
  informativeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    borderRadius: AppTheme.borderRadius.large,
    padding: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  informativeTextsCol: {
    flex: 1,
  },
  informativeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  informativeValueText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppTheme.colors.primary,
    borderRadius: AppTheme.borderRadius.medium,
    paddingVertical: 14,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
