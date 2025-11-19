import { supabase } from './supabase';
import type { NotificationType } from '../types/database';

interface SendNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

export async function sendNotification(params: SendNotificationParams): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.error('No session found');
      return;
    }

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Fehler beim Senden der Benachrichtigung');
    }
  } catch (error) {
    console.error('Error sending notification:', error);
  }
}

// Hilfsfunktionen für spezifische Benachrichtigungen

export async function notifyShiftAssigned(
  employeeId: string,
  shiftData: {
    date: string;
    startTime: string;
    endTime: string;
    locationName: string;
    locationAddress?: string;
    notes?: string;
  }
): Promise<void> {
  await sendNotification({
    userId: employeeId,
    type: 'SHIFT_ASSIGNED',
    title: 'Neue Schicht zugewiesen',
    message: `Du wurdest für eine Schicht am ${new Date(shiftData.date).toLocaleDateString('de-DE')} von ${shiftData.startTime} bis ${shiftData.endTime} bei ${shiftData.locationName} eingeteilt.`,
    actionUrl: '/employee-dashboard',
    metadata: {
      date: shiftData.date,
      shiftData: {
        date: shiftData.date,
        startTime: shiftData.startTime,
        endTime: shiftData.endTime,
        locationName: shiftData.locationName,
        locationAddress: shiftData.locationAddress,
        notes: shiftData.notes,
      },
    },
  });
}

export async function notifyShiftChanged(
  employeeId: string,
  shiftData: {
    date: string;
    startTime: string;
    endTime: string;
    locationName: string;
    locationAddress?: string;
    notes?: string;
  },
  changes: string
): Promise<void> {
  await sendNotification({
    userId: employeeId,
    type: 'SHIFT_CHANGED',
    title: 'Schicht geändert',
    message: `Deine Schicht am ${new Date(shiftData.date).toLocaleDateString('de-DE')} wurde geändert: ${changes}`,
    actionUrl: '/employee-dashboard',
    metadata: {
      date: shiftData.date,
      changes: changes,
      shiftData: {
        date: shiftData.date,
        startTime: shiftData.startTime,
        endTime: shiftData.endTime,
        locationName: shiftData.locationName,
        locationAddress: shiftData.locationAddress,
        notes: shiftData.notes,
      },
    },
  });
}

export async function notifyShiftCancelled(
  employeeId: string,
  shiftData: {
    date: string;
    startTime: string;
    endTime: string;
    locationName?: string;
    locationAddress?: string;
  }
): Promise<void> {
  await sendNotification({
    userId: employeeId,
    type: 'SHIFT_CANCELLED',
    title: 'Schicht abgesagt',
    message: `Deine Schicht am ${new Date(shiftData.date).toLocaleDateString('de-DE')} von ${shiftData.startTime} bis ${shiftData.endTime} wurde abgesagt.`,
    actionUrl: '/employee-dashboard',
    metadata: {
      date: shiftData.date,
      shiftData: {
        date: shiftData.date,
        startTime: shiftData.startTime,
        endTime: shiftData.endTime,
        locationName: shiftData.locationName || '',
        locationAddress: shiftData.locationAddress,
      },
    },
  });
}

export async function notifyAdmins(
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    // Alle Admins laden
    const { data: admins } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'ADMIN');

    if (!admins) return;

    // Benachrichtigung an alle Admins senden
    await Promise.all(
      admins.map((admin) =>
        sendNotification({
          userId: admin.id,
          type,
          title,
          message,
          metadata,
        })
      )
    );
  } catch (error) {
    console.error('Error notifying admins:', error);
  }
}
