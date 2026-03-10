// utils/storage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

/* TOKEN MANAGEMENT */
export const saveToken = async (token: string) => {
  await AsyncStorage.setItem('token', token);
};

export const getToken = async () => {
  return await AsyncStorage.getItem('token');
};

export const clearToken = async () => {
  await AsyncStorage.removeItem('token');
};

/* USER DATA */
export const saveUser = async (user: any) => {
  await AsyncStorage.setItem('user', JSON.stringify(user));
};

export const getUser = async () => {
  const user = await AsyncStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

export const clearUser = async () => {
  await AsyncStorage.removeItem('user');
};