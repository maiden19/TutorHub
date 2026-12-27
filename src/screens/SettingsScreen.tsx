import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Pressable,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const REMINDER_KEY = 'tutorhub_session_reminder_enabled';
const TIMING_KEY = 'tutorhub_session_reminder_timing';

const reminderOptions = [
  { label: '15 minutes before', value: '15' },
  { label: '30 minutes before', value: '30' },
  { label: '1 hour before', value: '60' },
];

export default function SettingsScreen() {
  const { theme, colors, setTheme } = useTheme();

  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [reminderTiming, setReminderTiming] = useState('30');
  const [isLoaded, setIsLoaded] = useState(false);

  const isDarkMode = theme === 'dark';

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const enabled = await AsyncStorage.getItem(REMINDER_KEY);
        const timing = await AsyncStorage.getItem(TIMING_KEY);

        if (enabled !== null) {
          setRemindersEnabled(enabled === 'true');
        }

        if (timing !== null && ['15', '30', '60'].includes(timing)) {
          setReminderTiming(timing);
        }
      } catch {
        Alert.alert('Error', 'Unable to load reminder preferences.');
      } finally {
        setIsLoaded(true);
      }
    };

    void loadPreferences();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    const savePreferences = async () => {
      try {
        await AsyncStorage.multiSet([
          [REMINDER_KEY, String(remindersEnabled)],
          [TIMING_KEY, reminderTiming],
        ]);
      } catch {
        Alert.alert('Error', 'Unable to save reminder preferences.');
      }
    };

    void savePreferences();
  }, [remindersEnabled, reminderTiming, isLoaded]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        Settings
      </Text>

      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
        Customize your TutorHub experience.
      </Text>

      <View
        style={[
          styles.section,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Appearance
        </Text>

        <View style={styles.settingRow}>
          <View style={styles.iconContainer}>
            <Ionicons
              name={isDarkMode ? 'moon' : 'sunny'}
              size={23}
              color={colors.primary}
            />
          </View>

          <View style={styles.settingInfo}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              Dark Mode
            </Text>
            <Text style={[styles.settingDescription, { color: colors.secondaryText }]}>
              {isDarkMode ? 'Dark appearance is enabled' : 'Light appearance is enabled'}
            </Text>
          </View>

          <Switch
            value={isDarkMode}
            onValueChange={(value) => {
              void setTheme(value ? 'dark' : 'light');
            }}
            trackColor={{
              false: '#C7C5D3',
              true: '#7770B5',
            }}
            thumbColor={isDarkMode ? '#FFFFFF' : '#F4F4F5'}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Pressable
          style={styles.themeOption}
          onPress={() => setTheme('light')}
        >
          <Ionicons name="sunny-outline" size={21} color={colors.primary} />
          <Text style={[styles.optionText, { color: colors.text }]}>
            Light Mode
          </Text>
          {theme === 'light' && (
            <Ionicons name="checkmark-circle" size={21} color={colors.primary} />
          )}
        </Pressable>

        <Pressable
          style={styles.themeOption}
          onPress={() => setTheme('dark')}
        >
          <Ionicons name="moon-outline" size={21} color={colors.primary} />
          <Text style={[styles.optionText, { color: colors.text }]}>
            Dark Mode
          </Text>
          {theme === 'dark' && (
            <Ionicons name="checkmark-circle" size={21} color={colors.primary} />
          )}
        </Pressable>
      </View>

      <View
        style={[
          styles.section,
          styles.reminderSection,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Session Reminders
        </Text>

        <View style={styles.settingRow}>
          <View style={styles.iconContainer}>
            <Ionicons
              name="notifications-outline"
              size={23}
              color={colors.primary}
            />
          </View>

          <View style={styles.settingInfo}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              Enable Reminders
            </Text>
            <Text style={[styles.settingDescription, { color: colors.secondaryText }]}>
              Manage your session reminder preference.
            </Text>
          </View>

          <Switch
            value={remindersEnabled}
            onValueChange={setRemindersEnabled}
            trackColor={{
              false: '#C7C5D3',
              true: '#7770B5',
            }}
            thumbColor={remindersEnabled ? '#FFFFFF' : '#F4F4F5'}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Text style={[styles.settingTitle, { color: colors.text, marginBottom: 10 }]}>
          Remind me
        </Text>

        {reminderOptions.map((option) => {
          const selected = reminderTiming === option.value;

          return (
            <Pressable
              key={option.value}
              disabled={!remindersEnabled}
              style={[
                styles.reminderOption,
                {
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected
                    ? colors.primary + '15'
                    : 'transparent',
                  opacity: remindersEnabled ? 1 : 0.4,
                },
              ]}
              onPress={() => setReminderTiming(option.value)}
            >
              <Text style={[styles.optionText, { color: colors.text }]}>
                {option.label}
              </Text>

              {selected && (
                <Ionicons
                  name="checkmark-circle"
                  size={21}
                  color={colors.primary}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.footer, { color: colors.secondaryText }]}>
        Your preferences are saved automatically on this device.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 6,
    marginBottom: 25,
  },
  section: {
    borderRadius: 15,
    padding: 18,
    borderWidth: 1,
  },
  reminderSection: {
    marginTop: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 18,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEEEF8',
  },
  settingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingDescription: {
    fontSize: 11,
    marginTop: 4,
  },
  divider: {
    height: 1,
    marginVertical: 17,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  reminderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    padding: 13,
    marginBottom: 9,
  },
  footer: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
  },
});
