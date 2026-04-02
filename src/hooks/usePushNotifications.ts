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
            vapidKey: 'BOrvuS27nOstPFs7flnObkrVNzF7u3i2QzcvjBa1UTsG9WwkpVbCmFv3v6DSB5WZr4_g6bUxdX1TJECy92PgHEU'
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
