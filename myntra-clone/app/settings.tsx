import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Settings as SettingsIcon,
  Bell,
  Shield,
  HelpCircle,
  Info,
  Moon,
  Sun,
  Smartphone,
  Globe,
  FileText,
  Trash2,
  ChevronRight,
} from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import * as Linking from "expo-linking";

type ThemeMode = "light" | "dark" | "system";

export default function Settings() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [themeMode, setThemeMode] = useState<ThemeMode>("light");
  const [notifications, setNotifications] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [offers, setOffers] = useState(false);
  const [biometricAuth, setBiometricAuth] = useState(false);

  const handleThemeChange = (mode: ThemeMode) => {
    setThemeMode(mode);
    // Here you would typically update your theme context/store
    // For example: updateTheme(mode);
  };

  const handleClearCache = () => {
    Alert.alert(
      "Clear Cache",
      "Are you sure you want to clear all cached data?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: () => {
            // Implement cache clearing logic
            Alert.alert("Success", "Cache cleared successfully");
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This action is irreversible. All your data will be permanently deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            // Implement account deletion logic
            Alert.alert(
              "Account Deleted",
              "Your account has been deleted successfully."
            );
          },
        },
      ]
    );
  };

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            await signOut();
            router.replace("/");
          },
        },
      ]
    );
  };

  const openLink = (url: string) => {
    Linking.openURL(url).catch((err) =>
      Alert.alert("Error", "Could not open the link")
    );
  };

  const menuSections = [
    {
      title: "Appearance",
      items: [
        {
          icon: themeMode === "dark" ? Moon : themeMode === "light" ? Sun : Smartphone,
          label: "Theme",
          description: themeMode.charAt(0).toUpperCase() + themeMode.slice(1),
          type: "select" as const,
          options: [
            { label: "Light", value: "light", icon: Sun },
            { label: "Dark", value: "dark", icon: Moon },
            { label: "System", value: "system", icon: Smartphone },
          ],
        },
      ],
    },
    {
      title: "Notifications",
      items: [
        {
          icon: Bell,
          label: "Push Notifications",
          description: "Receive app notifications",
          type: "switch" as const,
          value: notifications,
          onValueChange: setNotifications,
        },
        {
          icon: Bell,
          label: "Email Updates",
          description: "Receive order updates via email",
          type: "switch" as const,
          value: emailUpdates,
          onValueChange: setEmailUpdates,
        },
        {
          icon: Bell,
          label: "Special Offers",
          description: "Get notified about promotions",
          type: "switch" as const,
          value: offers,
          onValueChange: setOffers,
        },
      ],
    },
    {
      title: "Security",
      items: [
        {
          icon: Shield,
          label: "Biometric Login",
          description: Platform.OS === "ios" ? "Use Face ID" : "Use fingerprint",
          type: "switch" as const,
          value: biometricAuth,
          onValueChange: setBiometricAuth,
        },
      ],
    },
    {
      title: "Support",
      items: [
        {
          icon: HelpCircle,
          label: "Help Center",
          description: "Get help with your account",
          type: "link" as const,
          onPress: () => openLink("https://help.example.com"),
        },
        {
          icon: FileText,
          label: "Terms of Service",
          type: "link" as const,
          onPress: () => openLink("https://example.com/terms"),
        },
        {
          icon: Shield,
          label: "Privacy Policy",
          type: "link" as const,
          onPress: () => openLink("https://example.com/privacy"),
        },
        {
          icon: Info,
          label: "About",
          description: `Version 1.0.0`,
          type: "link" as const,
          onPress: () => Alert.alert("About", "Shopping App v1.0.0\n© 2024 All rights reserved"),
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          icon: Trash2,
          label: "Clear Cache",
          type: "action" as const,
          onPress: handleClearCache,
          color: "#ff6b6b",
        },
        {
          icon: Trash2,
          label: "Delete Account",
          type: "action" as const,
          onPress: handleDeleteAccount,
          color: "#ff6b6b",
        },
      ],
    },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ChevronRight size={24} color="#3e3e3e" style={{ transform: [{ rotate: '180deg' }] }} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Info Card */}
        <View style={styles.userCard}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.fullName?.charAt(0).toUpperCase() || "U"}
              </Text>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{user?.fullName || "User"}</Text>
              <Text style={styles.userEmail}>{user?.email || "user@example.com"}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => router.push("/profile/edit")}
          >
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Settings Sections */}
        {menuSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, itemIndex) => (
                <View key={itemIndex}>
                  {item.type === "select" ? (
                    <ThemeSelector
                      icon={item.icon}
                      label={item.label}
                      description={item.description}
                      value={themeMode}
                      options={item.options}
                      onSelect={handleThemeChange}
                    />
                  ) : item.type === "switch" ? (
                    <SettingSwitch
                      icon={item.icon}
                      label={item.label}
                      description={item.description}
                      value={item.value}
                      onValueChange={item.onValueChange}
                    />
                  ) : item.type === "link" ? (
                    <TouchableOpacity
                      style={styles.menuItem}
                      onPress={item.onPress}
                    >
                      <View style={styles.menuItemLeft}>
                        <item.icon size={22} color="#3e3e3e" />
                        <View style={styles.menuItemContent}>
                          <Text style={styles.menuItemLabel}>{item.label}</Text>
                          {item.description && (
                            <Text style={styles.menuItemDescription}>
                              {item.description}
                            </Text>
                          )}
                        </View>
                      </View>
                      <ChevronRight size={20} color="#999" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.menuItem}
                      onPress={item.onPress}
                    >
                      <View style={styles.menuItemLeft}>
                        <item.icon size={22} color={item.color || "#3e3e3e"} />
                        <Text style={[styles.menuItemLabel, { color: item.color || "#3e3e3e" }]}>
                          {item.label}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}
                  
                  {itemIndex < section.items.length - 1 && (
                    <View style={styles.divider} />
                  )}
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Shopping App v1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

// Theme Selector Component
interface ThemeSelectorProps {
  icon: React.ComponentType<any>;
  label: string;
  description: string;
  value: ThemeMode;
  options: Array<{
    label: string;
    value: ThemeMode;
    icon: React.ComponentType<any>;
  }>;
  onSelect: (mode: ThemeMode) => void;
}

function ThemeSelector({
  icon: Icon,
  label,
  description,
  value,
  options,
  onSelect,
}: ThemeSelectorProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <TouchableOpacity
        style={styles.menuItem}
        onPress={() => setExpanded(!expanded)}
      >
        <View style={styles.menuItemLeft}>
          <Icon size={22} color="#3e3e3e" />
          <View style={styles.menuItemContent}>
            <Text style={styles.menuItemLabel}>{label}</Text>
            <Text style={styles.menuItemDescription}>{description}</Text>
          </View>
        </View>
        <ChevronRight 
          size={20} 
          color="#999" 
          style={{ transform: [{ rotate: expanded ? '270deg' : '90deg' }] }}
        />
      </TouchableOpacity>
      
      {expanded && (
        <View style={styles.themeOptions}>
          {options.map((option, index) => {
            const OptionIcon = option.icon;
            const isSelected = value === option.value;
            
            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.themeOption,
                  isSelected && styles.themeOptionSelected,
                ]}
                onPress={() => {
                  onSelect(option.value);
                  setExpanded(false);
                }}
              >
                <OptionIcon 
                  size={20} 
                  color={isSelected ? "#fff" : "#666"} 
                />
                <Text style={[
                  styles.themeOptionLabel,
                  isSelected && styles.themeOptionLabelSelected,
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </>
  );
}

// Switch Component
interface SettingSwitchProps {
  icon: React.ComponentType<any>;
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

function SettingSwitch({
  icon: Icon,
  label,
  description,
  value,
  onValueChange,
}: SettingSwitchProps) {
  return (
    <View style={styles.menuItem}>
      <View style={styles.menuItemLeft}>
        <Icon size={22} color="#3e3e3e" />
        <View style={styles.menuItemContent}>
          <Text style={styles.menuItemLabel}>{label}</Text>
          <Text style={styles.menuItemDescription}>{description}</Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: "#e0e0e0", true: "#ff3f6c" }}
        thumbColor="#fff"
        ios_backgroundColor="#e0e0e0"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1a1a1a",
  },
  content: {
    flex: 1,
  },
  userCard: {
    backgroundColor: "#fff",
    margin: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#ff3f6c",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  userDetails: {
    marginLeft: 15,
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
  },
  editButton: {
    backgroundColor: "#f0f0f0",
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginLeft: 20,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionCard: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    minHeight: 56,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  menuItemContent: {
    marginLeft: 12,
    flex: 1,
  },
  menuItemLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  menuItemDescription: {
    fontSize: 12,
    color: "#666",
  },
  divider: {
    height: 1,
    backgroundColor: "#f0f0f0",
    marginHorizontal: 16,
  },
  themeOptions: {
    backgroundColor: "#f8f9fa",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  themeOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  themeOptionSelected: {
    backgroundColor: "#ff3f6c",
  },
  themeOptionLabel: {
    fontSize: 14,
    color: "#666",
    marginLeft: 12,
  },
  themeOptionLabelSelected: {
    color: "#fff",
    fontWeight: "500",
  },
  logoutButton: {
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginVertical: 20,
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ff6b6b",
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ff6b6b",
  },
  footer: {
    alignItems: "center",
    paddingVertical: 20,
  },
  footerText: {
    fontSize: 12,
    color: "#999",
  },
});