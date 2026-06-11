import type { Doctor } from '../types';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Doctors: undefined;
  Appointments: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  BookAppointment: { doctor: Doctor };
};
