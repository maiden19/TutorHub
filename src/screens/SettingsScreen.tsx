
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function SettingsScreen() {
  const { theme, colors, setTheme } = useTheme();

  const isDarkMode = theme === 'dark';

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

      <Text style={[styles.footer, { color: colors.secondaryText }]}>
        Your appearance preference is saved automatically.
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
  footer: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
  },
});
