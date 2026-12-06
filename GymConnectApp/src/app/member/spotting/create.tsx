
import { router } from 'expo-router';
import { useMemo } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  useSocialTheme,
  type SocialTheme,
} from '@/hooks/use-social-theme';

import {
  useCreateSpotRequestViewModel,
} from '@/features/spotting/useCreateSpotRequestViewModel';

import {
  ExerciseVideoGuides,
} from '@/features/spotting/ExerciseVideoGuides';

export default function CreateSpotRequestScreen() {
  const colors = useSocialTheme();

  const styles = useMemo(
    () => createStyles(colors),
    [colors]
  );

  const {
    exercise,
    setExercise,
    location,
    setLocation,
    weight,
    setWeight,
    selector,
    setSelector,
    options,
    myActiveRequest,
    canRequestSpot,
    attendanceReady,
    branchName,
    equipmentLoading,
    equipmentError,
    isSubmitting,
    submitRequest,
  } = useCreateSpotRequestViewModel();

  const locked = !!myActiveRequest || isSubmitting;

  async function handleSubmit() {
    if (isSubmitting) return;

    const result = await submitRequest();

    if (result.type === 'not-ready') return;

    if (result.type === 'check-in') {
      router.push('/member/branch');
      return;
    }

    if (result.type === 'error') {
      Alert.alert(result.title, result.message);
      return;
    }

    router.replace({
      pathname: '/member/spotting',
      params: {
        tab: 'mine',
      },
    });
  }

  function openEquipmentSelector() {
    if (!attendanceReady || locked) return;

    if (!canRequestSpot) {
      Alert.alert(
        'Check-in required',
        'Please check into your gym branch first.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Check in',
            onPress: () => router.push('/member/branch'),
          },
        ]
      );

      return;
    }

    setSelector('location');
  }

  return (
    <SafeAreaView
      style={styles.screen}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.pageContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          <View style={styles.sheet}>

            {/* Decorative bottom-sheet handle */}

            <View style={styles.handle} />

            {/* Header */}

            <View style={styles.headerRow}>

              <Text style={styles.eyebrow}>
                NEW REQUEST
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close spot request form"
                onPress={() => router.back()}
                style={styles.closeIcon}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color={colors.text}
                />
              </Pressable>

            </View>

            <Text style={styles.title}>
              What do you need help with?
            </Text>

            <Text style={styles.description}>
              {canRequestSpot && branchName
                ? `Eligible members at ${branchName} can see your request.`
                : 'Check into your gym branch before requesting a spotter.'}
            </Text>

            {/* Exercise selector */}

            <View style={styles.fieldGroup}>

              <Text style={styles.label}>
                Exercise
              </Text>

              <Pressable
                accessibilityRole="button"
                style={styles.field}
                disabled={locked}
                onPress={() => setSelector('exercise')}
              >
                <Text
                  style={[
                    styles.fieldText,
                    !exercise && styles.placeholder,
                  ]}
                >
                  {exercise || 'Select an exercise'}
                </Text>

                <Ionicons
                  name="chevron-down"
                  size={19}
                  color={colors.textSecondary}
                />
              </Pressable>

              {/* YouTube Data API integration */}

              <ExerciseVideoGuides exercise={exercise} />

            </View>

            {/* Optional weight */}

            <View style={styles.fieldGroup}>

              <View style={styles.labelRow}>

                <Text style={styles.label}>
                  Weight
                </Text>

                <Text style={styles.optional}>
                  Optional
                </Text>

              </View>

              <View style={styles.field}>

                <TextInput
                  style={styles.weightInput}
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="e.g. 80"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="decimal-pad"
                  editable={!locked}
                  accessibilityLabel="Weight in kilograms"
                />

                <Text style={styles.unit}>
                  kg
                </Text>

              </View>

            </View>

            {/* Live equipment selector */}

            <View style={styles.fieldGroup}>

              <Text style={styles.label}>
                Equipment
              </Text>

              <Pressable
                accessibilityRole="button"
                style={styles.field}
                onPress={openEquipmentSelector}
                disabled={
                  locked ||
                  equipmentLoading ||
                  !attendanceReady
                }
              >
                <Text
                  style={[
                    styles.fieldText,
                    !location && styles.placeholder,
                  ]}
                >
                  {equipmentLoading
                    ? 'Loading equipment...'
                    : location || 'Select equipment'}
                </Text>

                {equipmentLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.accentText}
                  />
                ) : (
                  <Ionicons
                    name="chevron-down"
                    size={19}
                    color={colors.textSecondary}
                  />
                )}

              </Pressable>

              {equipmentError ? (
                <Text style={styles.error}>
                  {equipmentError}
                </Text>
              ) : null}

            </View>

            {/* Branch information */}

            <View style={styles.branchCard}>

              <View style={styles.branchIcon}>
                <Ionicons
                  name="location-outline"
                  size={23}
                  color={colors.black}
                />
              </View>

              <View style={styles.flex}>

                <Text style={styles.infoTitle}>
                  {branchName || 'Check-in required'}
                </Text>

                <Text style={styles.infoText}>
                  Only eligible members at this branch
                  can accept your request.
                </Text>

              </View>

            </View>

            {/* Two-minute expiry notice */}

            <View style={styles.expiryCard}>

              <View style={styles.expiryIcon}>
                <Ionicons
                  name="time-outline"
                  size={25}
                  color={colors.danger}
                />
              </View>

              <View style={styles.flex}>

                <Text style={styles.infoTitle}>
                  Fast help, no stale requests
                </Text>

                <Text style={styles.infoText}>
                  Your request expires automatically
                  after 2 minutes if nobody accepts.
                </Text>

              </View>

            </View>

            {/* Submit request */}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                disabled: !attendanceReady || locked,
                busy: isSubmitting,
              }}
              style={({ pressed }) => [
                styles.submit,
                (
                  !attendanceReady ||
                  locked ||
                  pressed
                ) && styles.disabled,
              ]}
              disabled={!attendanceReady || locked}
              onPress={handleSubmit}
            >
              {isSubmitting ? (
                <ActivityIndicator
                  size="small"
                  color={colors.onPrimary}
                />
              ) : (
                <>
                  <Ionicons
                    name="flash-outline"
                    size={22}
                    color={colors.onPrimary}
                  />

                  <Text style={styles.submitText}>
                    {!attendanceReady
                      ? 'Loading check-in...'
                      : !canRequestSpot
                        ? 'Check in to request a spotter'
                        : myActiveRequest
                          ? 'Request already active'
                          : 'Request a spotter'}
                  </Text>
                </>
              )}
            </Pressable>

          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Exercise and equipment selection */}

      <Modal
        transparent
        visible={selector !== null}
        animationType="slide"
        onRequestClose={() => setSelector(null)}
      >
        <View style={styles.overlay}>

          <View style={styles.selectorSheet}>

            <View style={styles.handle} />

            <View style={styles.headerRow}>

              <Text style={styles.eyebrow}>
                {selector === 'exercise'
                  ? 'YOUR EXERCISE'
                  : 'YOUR EQUIPMENT'}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close selector"
                style={styles.closeIcon}
                onPress={() => setSelector(null)}
              >
                <Ionicons
                  name="close"
                  size={24}
                  color={colors.text}
                />
              </Pressable>

            </View>

            <Text style={styles.selectorTitle}>
              {selector === 'exercise'
                ? 'Select exercise'
                : 'Select equipment'}
            </Text>

            <ScrollView
              style={styles.optionList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {options.length === 0 ? (
                <Text style={styles.emptyText}>
                  {selector === 'location'
                    ? equipmentError ||
                      'No equipment is available at this branch.'
                    : 'No exercises available.'}
                </Text>
              ) : (
                options.map(option => {
                  const selected = selector === 'exercise'
                    ? exercise === option
                    : location === option;

                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.option,
                        selected && styles.optionSelected,
                      ]}
                      onPress={() => {
                        if (selector === 'exercise') {
                          setExercise(option);
                        } else {
                          setLocation(option);
                        }

                        setSelector(null);
                      }}
                    >

                      <Text
                        style={[
                          styles.optionText,
                          selected && styles.selectedText,
                        ]}
                      >
                        {option}
                      </Text>

                      {selected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={colors.black}
                        />
                      )}

                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              style={styles.closeButton}
              onPress={() => setSelector(null)}
            >
              <Text style={styles.closeText}>
                Close
              </Text>
            </Pressable>

          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const createStyles = (c: SocialTheme) =>
  StyleSheet.create({

    flex: {
      flex: 1,
    },

    screen: {
      flex: 1,
      backgroundColor: c.isDark
        ? '#090B09'
        : '#DCE4DF',
    },

    pageContent: {
      flexGrow: 1,
      justifyContent: 'flex-end',
      paddingTop: 22,
    },

    sheet: {
      backgroundColor: c.backgroundElement,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 22,
      paddingTop: 13,
      paddingBottom: 30,
      gap: 17,
    },

    handle: {
      width: 39,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.teal,
      alignSelf: 'center',
      opacity: 0.6,
      marginBottom: 5,
    },

    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    eyebrow: {
      color: c.textSecondary,
      fontWeight: '800',
      fontSize: 11,
      letterSpacing: 1.7,
    },

    closeIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },

    title: {
      color: c.text,
      fontSize: 29,
      fontWeight: '800',
      lineHeight: 34,
      letterSpacing: -1,
    },

    description: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 20,
      marginBottom: 4,
    },

    fieldGroup: {
      gap: 8,
    },

    label: {
      color: c.textSecondary,
      fontSize: 13,
      fontWeight: '800',
    },

    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    optional: {
      color: c.textSecondary,
      fontSize: 11,
    },

    field: {
      minHeight: 55,
      backgroundColor: c.backgroundSelected,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingHorizontal: 15,
      paddingVertical: 11,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },

    fieldText: {
      color: c.text,
      fontSize: 14,
      fontWeight: '600',
      flex: 1,
    },

    placeholder: {
      color: c.textSecondary,
      fontWeight: '400',
    },

    weightInput: {
      flex: 1,
      color: c.text,
      fontSize: 15,
      fontWeight: '600',
      padding: 0,
      minHeight: 30,
    },

    unit: {
      color: c.textSecondary,
      fontSize: 13,
      fontWeight: '700',
    },

    error: {
      color: c.danger,
      fontSize: 12,
      lineHeight: 18,
    },

    branchCard: {
      backgroundColor: c.accentSoft,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 13,
      padding: 13,
      gap: 12,
    },

    branchIcon: {
      width: 39,
      height: 39,
      borderRadius: 11,
      backgroundColor: c.teal,
      alignItems: 'center',
      justifyContent: 'center',
    },

    expiryCard: {
      backgroundColor: c.dangerSoft,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 13,
      padding: 14,
      gap: 12,
    },

    expiryIcon: {
      width: 39,
      height: 39,
      borderRadius: 11,
      backgroundColor: c.isDark
        ? '#50291E'
        : '#FFD3C6',
      justifyContent: 'center',
      alignItems: 'center',
    },

    infoTitle: {
      color: c.text,
      fontSize: 13,
      fontWeight: '800',
      marginBottom: 5,
    },

    infoText: {
      color: c.textSecondary,
      fontSize: 12,
      lineHeight: 18,
    },

    submit: {
      minHeight: 57,
      borderRadius: 13,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      padding: 14,
      gap: 10,
      marginTop: 3,
    },

    submitText: {
      color: c.onPrimary,
      fontWeight: '800',
      fontSize: 15,
      textAlign: 'center',
      flexShrink: 1,
    },

    disabled: {
      opacity: 0.5,
    },

    overlay: {
      flex: 1,
      backgroundColor: c.backdrop,
      justifyContent: 'flex-end',
    },

    selectorSheet: {
      backgroundColor: c.backgroundElement,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: 22,
      paddingBottom: 35,
      maxHeight: '85%',
      gap: 14,
    },

    selectorTitle: {
      color: c.text,
      fontSize: 23,
      fontWeight: '800',
      letterSpacing: -0.5,
    },

    optionList: {
      flexGrow: 0,
      flexShrink: 1,
    },

    option: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      padding: 16,
      backgroundColor: c.backgroundSelected,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 12,
      marginBottom: 9,
    },

    optionSelected: {
      backgroundColor: c.teal,
      borderColor: c.teal,
    },

    optionText: {
      color: c.text,
      fontSize: 14,
      fontWeight: '600',
      flex: 1,
    },

    selectedText: {
      color: c.black,
      fontWeight: '800',
    },

    emptyText: {
      color: c.textSecondary,
      fontSize: 14,
      textAlign: 'center',
      paddingVertical: 20,
    },

    closeButton: {
      backgroundColor: c.backgroundSelected,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 46,
      borderRadius: 11,
    },

    closeText: {
      color: c.text,
      fontWeight: '700',
      fontSize: 14,
    },

  });
