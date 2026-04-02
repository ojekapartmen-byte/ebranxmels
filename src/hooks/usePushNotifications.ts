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
            vapidKey: 'GANTI_DENGAN_VAPID_KEY_DARI_FIREBASE_CONSOLE'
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
