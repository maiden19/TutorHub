
export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  MainTabs: undefined;
  SessionDetails: { sessionId: number };
  BookSession: { sessionId: number };
  Settings: undefined;
};

export type TabParamList = {
  Sessions: undefined;
  Bookings: undefined;
  Profile: undefined;
};
