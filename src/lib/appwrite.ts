import 'react-native-url-polyfill/auto';
import Constants from 'expo-constants';
import { Account, Client, Push, TablesDB } from 'react-native-appwrite';

type Extra = {
  appwriteEndpoint: string;
  appwriteProjectId: string;
  appwritePushProviderId: string;
  databaseId: string;
  notificationsTableId: string;
  agentsTableId: string;
};

const extra = Constants.expoConfig?.extra as Extra;

// Dev-only overrides for pointing a debug build at a local Appwrite stack (see README).
export const config: Extra = {
  ...extra,
  appwriteEndpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT || extra.appwriteEndpoint,
  appwriteProjectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID || extra.appwriteProjectId,
  agentsTableId: extra.agentsTableId ?? 'agents',
};

export const client = new Client()
  .setEndpoint(config.appwriteEndpoint)
  .setProject(config.appwriteProjectId)
  .setPlatform('com.arnab.exploud');

if (process.env.EXPO_PUBLIC_APPWRITE_PUSH_ENDPOINT) {
  client.setPushEndpoint(process.env.EXPO_PUBLIC_APPWRITE_PUSH_ENDPOINT);
}

export const account = new Account(client);
export const tables = new TablesDB(client);
export const push = new Push(client);
