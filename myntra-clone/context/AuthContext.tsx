// context/AuthContext.tsx
import React, { createContext, useState, useContext, ReactNode, useEffect } from "react";
import { Alert } from "react-native";
import api from "@/utils/api";
import { saveToken, getToken, clearToken, saveUser, getUser, clearUser } from "@/utils/storage";

interface User {
  _id: string;
  fullName: string;
  email: string;
}

interface AuthResponse {
  success: boolean;
  user?: User;
  token?: string;
  message?: string;
}

interface AuthContextType {
  signUp: (fullName: string, email: string, password: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  isLoading: boolean;
  userToken: string | null;
  user: User | null;
  refreshUser: () => Promise<void>; // Added to refresh user data
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true); // Start with true for initial load
  const [userToken, setUserToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  // Load token and user from AsyncStorage when app starts
  useEffect(() => {
    const loadAuthData = async () => {
      try {
        setIsLoading(true);
        const token = await getToken();
        const userData = await getUser();
        
        if (token && userData) {
          setUserToken(token);
          setUser(userData);
          console.log("✅ Loaded auth data from storage");
        } else {
          // Clear any stale data
          setUserToken(null);
          setUser(null);
        }
      } catch (error) {
        console.error("❌ Error loading auth data:", error);
        // Clear data on error
        await clearToken();
        await clearUser();
        setUserToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadAuthData();
  }, []);

  // SIGN UP
  const signUp = async (fullName: string, email: string, password: string) => {
    try {
      setIsLoading(true);
      const response: AuthResponse = await api.post("/user/signup", { 
        fullName, 
        email, 
        password 
      });
      
      if (response.success && response.user && response.token) {
        // Save to AsyncStorage
        await saveToken(response.token);
        await saveUser(response.user);
        
        // Update state
        setUserToken(response.token);
        setUser(response.user);
        
        Alert.alert("Success", "Account created successfully!");
        return true;
      } else {
        throw new Error(response.message || "Signup failed");
      }
    } catch (error: any) {
      console.error("❌ Signup error:", error.message);
      Alert.alert("Error", error.message || "Signup failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // SIGN IN
  const signIn = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const response: AuthResponse = await api.post("/user/login", { 
        email, 
        password 
      });
      
      console.log("Login response:", response);
      
      if (response.success && response.user && response.token) {
        // Save to AsyncStorage
        await saveToken(response.token);
        await saveUser(response.user);
        
        // Update state
        setUserToken(response.token);
        setUser(response.user);
        
        Alert.alert("Success", "Logged in successfully!");
        return true;
      } else {
        throw new Error(response.message || "Login failed");
      }
    } catch (error: any) {
      console.error("❌ Login error:", error);
      Alert.alert(
        "Error", 
        error.message || "Invalid email or password"
      );
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // SIGN OUT
  const signOut = async () => {
    try {
      setIsLoading(true);
      
      // Clear AsyncStorage
      await clearToken();
      await clearUser();
      
      // Clear state
      setUserToken(null);
      setUser(null);
      
      Alert.alert("Success", "Logged out successfully!");
    } catch (error) {
      console.error("❌ SignOut error:", error);
      Alert.alert("Error", "Failed to logout");
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh user data from storage
  const refreshUser = async () => {
    try {
      const userData = await getUser();
      if (userData) {
        setUser(userData);
      }
    } catch (error) {
      console.error("❌ Error refreshing user:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      signUp, 
      signIn, 
      signOut, 
      isLoading, 
      userToken, 
      user,
      refreshUser 
    }}>
      {children}
    </AuthContext.Provider>
  );
};