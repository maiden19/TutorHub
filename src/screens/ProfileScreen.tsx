import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useBookingStore } from '../store/bookingStore';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../context/ThemeContext';

const DEFAULT_BORDER = '#F5A9C8';

const avatars = [
  { id: 'person', icon: 'person-outline' as const },
  { id: 'happy', icon: 'happy-outline' as const },
  { id: 'school', icon: 'school-outline' as const },
  { id: 'book', icon: 'book-outline' as const },
  { id: 'star', icon: 'star-outline' as const },
  { id: 'rocket', icon: 'rocket-outline' as const },
];

const borderColors = [
  DEFAULT_BORDER,
  '#A99BEA',
  '#8CCDBB',
  '#F2C47C',
  '#83B9E8',
];

export default function ProfileScreen() {
  const navigation = useNavigation<any>();

  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState('person');
  const [selectedBorder, setSelectedBorder] = useState(DEFAULT_BORDER);
  const [loggingOut, setLoggingOut] = useState(false);

  const bookings = useBookingStore((state) => state.bookings);
  const { user, signOut } = useAuth();
  const { colors, theme } = useTheme();

  const isDark = theme === 'dark';

  const email = user?.email ?? 'No email available';
  const fullName =
    user?.user_metadata?.full_name ?? 'Name not available';
  const studentId =
    user?.user_metadata?.student_id ?? 'Student ID not available';

  const userBookings = bookings.filter(
    (booking) => booking.user_id === user?.id,
  );

  const photoStorageKey = user?.id
    ? `tutorhub_profile_photo_${user.id}`
    : null;

  const avatarStorageKey = user?.id
    ? `tutorhub_avatar_${user.id}`
    : null;

  const borderStorageKey = user?.id
    ? `tutorhub_avatar_border_${user.id}`
    : null;

  useEffect(() => {
    let active = true;

    const loadProfileSettings = async () => {
      if (!photoStorageKey || !avatarStorageKey || !borderStorageKey) {
        return;
      }

      try {
        const [savedPhoto, savedAvatar, savedBorder] =
          await Promise.all([
            AsyncStorage.getItem(photoStorageKey),
            AsyncStorage.getItem(avatarStorageKey),
            AsyncStorage.getItem(borderStorageKey),
          ]);

        if (active) {
          setProfilePhoto(savedPhoto);
          if (savedAvatar) setSelectedAvatar(savedAvatar);
          if (savedBorder) setSelectedBorder(savedBorder);
        }
      } catch (error) {
        console.log('Failed to load profile settings:', error);
      }
    };

    loadProfileSettings();

    return () => {
      active = false;
    };
  }, [photoStorageKey, avatarStorageKey, borderStorageKey]);

  const saveProfilePhoto = async (uri: string) => {
    if (!photoStorageKey) {
      Alert.alert('Error', 'Please log in before saving your photo.');
      return;
    }

    try {
      await AsyncStorage.setItem(photoStorageKey, uri);
      setProfilePhoto(uri);
      Alert.alert('Success', 'Your profile photo has been saved.');
    } catch (error) {
      Alert.alert(
        'Save Failed',
        'Unable to save your profile photo. Please try again.',
      );
    }
  };

  const chooseAvatar = async (avatarId: string) => {
    if (!avatarStorageKey || !photoStorageKey) return;

    try {
      await AsyncStorage.setItem(avatarStorageKey, avatarId);
      await AsyncStorage.removeItem(photoStorageKey);

      setSelectedAvatar(avatarId);
      setProfilePhoto(null);
    } catch (error) {
      Alert.alert('Error', 'Unable to save your avatar.');
    }
  };

  const chooseBorder = async (color: string) => {
    if (!borderStorageKey) return;

    try {
      await AsyncStorage.setItem(borderStorageKey, color);
      setSelectedBorder(color);
    } catch (error) {
      Alert.alert('Error', 'Unable to save your border color.');
    }
  };

  const resetBorder = async () => {
    await chooseBorder(DEFAULT_BORDER);
  };

  const choosePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow TutorHub to access your photos.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        await saveProfilePhoto(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to select your photo.');
    }
  };

  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow TutorHub to use your camera.',
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        await saveProfilePhoto(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to take your photo.');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of TutorHub?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoggingOut(true);
              await signOut();
            } catch (error) {
              Alert.alert(
                'Logout Failed',
                error instanceof Error
                  ? error.message
                  : 'Something went wrong.',
              );
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ],
    );
  };

  const currentAvatar =
    avatars.find((avatar) => avatar.id === selectedAvatar) ??
    avatars[0];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        Profile
      </Text>

      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
        Manage your personal information.
      </Text>

      <View
        style={[
          styles.profileCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.photoContainer,
            { borderColor: selectedBorder },
          ]}
        >
          {profilePhoto ? (
            <Image
              source={{ uri: profilePhoto }}
              style={styles.photo}
            />
          ) : (
            <Ionicons
              name={currentAvatar.icon}
              size={58}
              color={selectedBorder}
            />
          )}
        </View>

        <Text style={[styles.name, { color: colors.text }]}>
          {fullName}
        </Text>

        <Text style={[styles.email, { color: colors.secondaryText }]}>
          {email}
        </Text>

        <Text style={[styles.bookingCount, { color: colors.secondaryText }]}>
          {userBookings.length} booking(s)
        </Text>

        <View style={styles.customizationSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Choose Your Avatar
          </Text>

          <Text style={[styles.helperText, { color: colors.secondaryText }]}>
            Select a preset avatar for your profile.
          </Text>

          <View style={styles.avatarOptions}>
            {avatars.map((avatar) => (
              <Pressable
                key={avatar.id}
                onPress={() => chooseAvatar(avatar.id)}
                style={[
                  styles.avatarOption,
                  {
                    backgroundColor: colors.background,
                    borderColor:
                      selectedAvatar === avatar.id
                        ? colors.primary
                        : colors.border,
                  },
                  selectedAvatar === avatar.id && styles.selectedOption,
                ]}
              >
                <Ionicons
                  name={avatar.icon}
                  size={27}
                  color={
                    selectedAvatar === avatar.id
                      ? colors.primary
                      : colors.secondaryText
                  }
                />
              </Pressable>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Profile Border Color
          </Text>

          <Text style={[styles.helperText, { color: colors.secondaryText }]}>
            Choose your favorite border color.
          </Text>

          <View style={styles.colorOptions}>
            {borderColors.map((color) => (
              <Pressable
                key={color}
                onPress={() => chooseBorder(color)}
                style={[
                  styles.colorOption,
                  {
                    backgroundColor: color,
                    borderColor:
                      selectedBorder === color
                        ? colors.text
                        : 'transparent',
                  },
                  selectedBorder === color && styles.selectedColor,
                ]}
              >
                {selectedBorder === color && (
                  <Ionicons name="checkmark" size={19} color="#FFFFFF" />
                )}
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={resetBorder}
            style={[
              styles.resetBorderButton,
              {
                borderColor: colors.border,
                backgroundColor: colors.background,
              },
            ]}
          >
            <Ionicons
              name="refresh-outline"
              size={16}
              color={colors.primary}
            />
            <Text style={[styles.resetBorderText, { color: colors.primary }]}>
              Reset to Default
            </Text>
          </Pressable>
        </View>

        <View style={styles.photoButtons}>
          <Pressable
            style={styles.primaryButton}
            onPress={choosePhoto}
          >
            <Text style={styles.primaryButtonText}>
              Choose Photo
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.secondaryButton,
              { borderColor: colors.primary },
            ]}
            onPress={takePhoto}
          >
            <Text
              style={[
                styles.secondaryButtonText,
                { color: colors.primary },
              ]}
            >
              Take Photo
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.infoTitle, { color: colors.text }]}>
            Profile Information
          </Text>

          <Text style={[styles.infoText, { color: colors.secondaryText }]}>
            Full Name: {fullName}
          </Text>

          <Text style={[styles.infoText, { color: colors.secondaryText }]}>
            Student ID: {studentId}
          </Text>

          <Text style={[styles.infoText, { color: colors.secondaryText }]}>
            Email: {email}
          </Text>

          <Text style={[styles.infoText, { color: colors.secondaryText }]}>
            Total Bookings: {userBookings.length}
          </Text>
        </View>

        <Pressable
          style={[
            styles.settingsButton,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
          onPress={() => navigation.navigate('Settings')}
        >
          <Ionicons
            name="settings-outline"
            size={21}
            color={colors.primary}
          />

          <Text style={[styles.settingsText, { color: colors.text }]}>
            Settings
          </Text>

          <Ionicons
            name="chevron-forward"
            size={20}
            color={colors.secondaryText}
          />
        </Pressable>

        <Pressable
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color="#DC2626" />
          ) : (
            <Text style={styles.logoutText}>Log Out</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 18,
    paddingBottom: 30,
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 5,
    marginBottom: 22,
  },
  profileCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
  },
  photoContainer: {
    width: 125,
    height: 125,
    borderRadius: 63,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    marginTop: 12,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  name: {
    fontSize: 19,
    fontWeight: 'bold',
    marginTop: 18,
  },
  email: {
    fontSize: 13,
    marginTop: 7,
  },
  bookingCount: {
    fontSize: 12,
    marginTop: 7,
  },
  customizationSection: {
    width: '100%',
    marginTop: 25,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 12,
  },
  helperText: {
    fontSize: 12,
    marginTop: 5,
  },
  avatarOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
    marginBottom: 12,
  },
  avatarOption: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedOption: {
    borderWidth: 2.5,
  },
  colorOptions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginTop: 15,
    marginBottom: 12,
  },
  colorOption: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedColor: {
    borderWidth: 3,
  },
  resetBorderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    borderWidth: 1,
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 13,
    marginTop: 8,
  },
  resetBorderText: {
    fontSize: 12,
    fontWeight: '600',
  },
  photoButtons: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 24,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#201568',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  infoCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    marginTop: 22,
  },
  infoTitle: {
    fontWeight: 'bold',
    fontSize: 13,
    marginBottom: 10,
  },
  infoText: {
    fontSize: 12,
    marginTop: 7,
  },
  settingsButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 20,
    gap: 12,
  },
  settingsText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  logoutButton: {
    marginTop: 22,
    padding: 12,
  },
  logoutText: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 13,
  },
});
