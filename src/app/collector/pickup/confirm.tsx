import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import PickupService from '../../../../services/pickup.service';
import { Input, ScreenContainer, ScreenHeader, ListContainer, Toast } from '../../../components/ui';
import { theme } from '../../../theme/tokens';

export default function PickupConfirmScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const [weight, setWeight] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [weightError, setWeightError] = useState('');
  const [confirmationError, setConfirmationError] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleReport = async () => {
    const weightNum = parseFloat(weight);

    if (!weight.trim() || isNaN(weightNum) || weightNum <= 0) {
      setWeightError('Enter a collected weight greater than 0 kg');
      setConfirmationError('');
      return;
    }
    if (!confirmed) {
      setConfirmationError('Confirm that the quantity is accurate');
      setWeightError('');
      return;
    }

    setWeightError('');
    setConfirmationError('');
    setLoading(true);
    try {
      await PickupService.validateCompletedPickup(Number(id), weightNum);
      showToast('Collection validated successfully');
      setTimeout(() => router.replace('/collector' as any), 1500);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Failed to report collection';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer
      backgroundColor={theme.colors.canvas.secondary}
      contentContainerStyle={{ paddingHorizontal: 0 }}
    >
      <ScreenHeader
        title="Report quantity"
        showBack={true}
        showBell={true}
        backgroundColor={theme.colors.canvas.secondary}
      />
      <ListContainer contentContainerStyle={styles.listContent}>
        <View style={styles.introSection}>
          <Text style={styles.introTitle}>Collection confirmation</Text>
          <Text style={styles.introDesc}>
            Enter the measured quantity and confirm the collection is ready for verification.
          </Text>
        </View>
        <Input
          label="Collected weight (kg)"
          icon="layers"
          size="md"
          value={weight}
          onChangeText={(value) => {
            setWeight(value);
            if (weightError) setWeightError('');
          }}
          placeholder="0.0"
          keyboardType="decimal-pad"
          error={weightError}
          containerStyle={styles.weightInput}
          accessibilityLabel="Collected weight in kilograms"
          accessibilityHint="Enter a quantity greater than zero"
        />
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setConfirmed(!confirmed)}
          style={[
            styles.checkboxContainer,
            confirmed && styles.checkboxConfirmed
          ]}
        >
          <View style={[
            styles.checkbox,
            confirmed && styles.checkboxChecked
          ]}>
            {confirmed && <Feather name="check" size={14} color="white" />}
          </View>
          <Text style={[
            styles.checkboxLabel,
            confirmed && styles.checkboxLabelConfirmed
          ]}>
            I confirm the waste has been collected and the weight entered is accurate.
          </Text>
        </TouchableOpacity>
        {confirmationError ? <Text style={styles.fieldError}>{confirmationError}</Text> : null}
        <View style={styles.disclaimer}>
          <Feather name="alert-triangle" size={18} color={theme.colors.status.pending.text} />
          <Text style={styles.disclaimerText}>
            The supplier will verify this quantity. If they reject it, you will need to re-collect.
          </Text>
        </View>
      </ListContainer>
      <View style={styles.buttonSection}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleReport}
          disabled={loading}
          style={[
            styles.completeButton,
            loading && styles.completeButtonLoading
          ]}
        >
          {loading
            ? <ActivityIndicator color="white" />
            : <>
                <Feather name="send" size={20} color="white" />
                <Text style={styles.completeButtonText}>Send for verification</Text>
              </>
          }
        </TouchableOpacity>
      </View>
      {toast && <Toast visible={true} message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  introSection: {
    marginBottom: theme.spacing.xl,
  },
  introTitle: {
    fontSize: theme.typography.fontSize.xl.size,
    fontFamily: theme.typography.fontFamily.semiBold,
    color: theme.colors.text.primary,
  },
  introDesc: {
    fontSize: theme.typography.fontSize.base.size,
    color: theme.colors.text.secondary,
    marginTop: theme.spacing.md,
    lineHeight: 20,
  },
  weightInput: {
    marginBottom: theme.spacing.md,
  },
  fieldError: {
    color: theme.colors.error,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.medium,
    marginTop: -theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.canvas.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
    borderRadius: theme.radius.xl,
    marginBottom: theme.spacing.xl,
  },
  checkboxConfirmed: {
    backgroundColor: theme.colors.emerald[50],
    borderColor: theme.colors.emerald[200],
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0.5,
    marginRight: theme.spacing.sm,
    borderColor: theme.colors.border.default,
    backgroundColor: theme.colors.canvas.primary,
  },
  checkboxChecked: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.medium,
    color: theme.colors.text.secondary,
    lineHeight: 20,
  },
  checkboxLabelConfirmed: {
    color: theme.colors.emerald[800],
    fontFamily: theme.typography.fontFamily.semiBold,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.status.pending.bg,
    borderWidth: 1,
    borderColor: theme.colors.status.pending.bg,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing['2xl'],
    gap: theme.spacing.sm,
  },
  disclaimerText: {
    flex: 1,
    fontSize: theme.typography.fontSize.sm.size,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.colors.status.pending.text,
    lineHeight: 20,
  },
  buttonSection: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.canvas.primary,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.default,
  },
  listContent: {
    paddingHorizontal: theme.layout.compactPadding,
    paddingBottom: theme.layout.tabBarBottom,
  },
  completeButton: {
    height: 48,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  completeButtonLoading: {
    backgroundColor: theme.colors.text.tertiary,
  },
  completeButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.fontSize.base.size,
    fontFamily: theme.typography.fontFamily.bold,
  },
});
