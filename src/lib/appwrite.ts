import 'react-native-url-polyfill/auto';
import Constants from 'expo-constants';
import { Account, Client, Push, TablesDB } from 'react-native-appwrite';

type Extra = {
  appwriteEndpoint: string;
  appwriteProjectId: string;
  appwritePushProviderId: string;
  databaseId: string;
  notificationsTableId: string;
};

export const config = Constants.expoConfig?.extra as Extra;

export const client = new Client()
  .setEndpoint(config.appwriteEndpoint)
  .setProject(config.appwriteProjectId)
  .setPlatform('com.arnab.exploud');

export const account = new Account(client);
export const tables = new TablesDB(client);
export const push = new Push(client);
