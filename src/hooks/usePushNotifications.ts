import { useEffect } from 'react';
import { getToken, onMessage } from 'firebase/messaging';
import { messaging } from '../lib/firebase';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export const usePushNotifications = () => {
  useEffect(() => {
    const requestPermissionAndSaveToken = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;

        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          const token = await getToken(messaging, {
            vapidKey: 'BBRSj8CHt6IhIKXl6XJskqkruZ_giY242-mFC6yC5QxOicmoMfaUifZRTDU7fYLXGSMUn_2PFrwerDoSdv-CLtA'
          });
          console.log('FCM Token:', token);

          // Save token to Supabase
          const { error } = await supabase
            .from('fcm_tokens')
            .upsert(
              {
                user_id: session.user.id,
                token,
                device_info: navigator.userAgent,
              },
              { onConflict: 'user_id,token' }
            );

          if (error) {
            console.error('Error saving FCM token:', error);
          } else {
            console.log('FCM token saved to Supabase');
          }
        } else {
          console.log('Permission denied');
        }
      } catch (error) {
        console.error('Error requesting permission', error);
      }
    };

    requestPermissionAndSaveToken();

    const unsubscribe = onMessage(messaging, (payload) => {
      toast.info(payload.notification?.title || 'Notifikasi Baru', {
        description: payload.notification?.body,
      });
    });

    return () => {
      unsubscribe();
    };
  }, []);
};
