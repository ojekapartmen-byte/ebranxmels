import { useEffect } from 'react';
import { getToken, onMessage } from 'firebase/messaging';
import { messaging } from '../lib/firebase';
import { toast } from 'sonner';

export const usePushNotifications = () => {
  useEffect(() => {
    const requestPermission = async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          const token = await getToken(messaging, {
            // VAPID Key sudah diupdate dengan yang baru
            vapidKey: 'BBRSj8CHt6IhIKXl6XJskqkruZ_giY242-mFC6yC5QxOicmoMfaUifZRTDU7fYLXGSMUn_2PFrwerDoSdv-CLtA'
          });
          console.log('FCM Token:', token);
        } else {
          console.log('Permission denied');
        }
      } catch (error) {
        console.error('Error requesting permission', error);
      }
    };

    requestPermission();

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
