import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://zgwduhnijpjpfotlobnp.supabase.co';

const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_AF05XRCRJmWBmNNdf20mBg_uGkPJXy0';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);