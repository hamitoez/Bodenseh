import { useState } from 'react';
import { Bell, Check, Trash2, CheckCheck, Filter } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { useNotifications } from '../hooks/useNotifications';
import type { Notification, NotificationType } from '../types/database';

export function NotificationCenter() {
  const { notifications, loading, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.read)
    : notifications;

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    toast.success('Alle Benachrichtigungen als gelesen markiert');
  };

  const handleDelete = async (id: string) => {
    await deleteNotification(id);
    toast.success('Benachrichtigung gelöscht');
  };

  const getNotificationIcon = (type: NotificationType) => {
    const iconClass = 'w-6 h-6';
    switch (type) {
      case 'SHIFT_ASSIGNED':
        return (
          <div className="bg-blue-100 p-3 rounded-xl">
            <Bell className={`${iconClass} text-blue-600`} strokeWidth={2.5} />
          </div>
        );
      case 'SHIFT_REMINDER':
        return (
          <div className="bg-orange-100 p-3 rounded-xl">
            <Bell className={`${iconClass} text-orange-600`} strokeWidth={2.5} />
          </div>
        );
      case 'SHIFT_CHANGED':
        return (
          <div className="bg-yellow-100 p-3 rounded-xl">
            <Bell className={`${iconClass} text-yellow-600`} strokeWidth={2.5} />
          </div>
        );
      case 'SHIFT_CANCELLED':
        return (
          <div className="bg-red-100 p-3 rounded-xl">
            <Bell className={`${iconClass} text-red-600`} strokeWidth={2.5} />
          </div>
        );
      case 'EMPLOYEE_SICK':
        return (
          <div className="bg-red-100 p-3 rounded-xl">
            <Bell className={`${iconClass} text-red-600`} strokeWidth={2.5} />
          </div>
        );
      case 'SHIFT_UNASSIGNED':
        return (
          <div className="bg-yellow-100 p-3 rounded-xl">
            <Bell className={`${iconClass} text-yellow-600`} strokeWidth={2.5} />
          </div>
        );
      default:
        return (
          <div className="bg-gray-100 p-3 rounded-xl">
            <Bell className={`${iconClass} text-gray-600`} strokeWidth={2.5} />
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Benachrichtigungen</h1>
            <p className="text-gray-600">
              {notifications.length} {notifications.length === 1 ? 'Benachrichtigung' : 'Benachrichtigungen'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Filter */}
            <div className="flex items-center bg-white rounded-xl border-2 border-gray-200 p-1">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filter === 'all'
                    ? 'bg-primary text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Alle
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filter === 'unread'
                    ? 'bg-primary text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Ungelesen
              </button>
            </div>

            {/* Alle als gelesen markieren */}
            {notifications.some(n => !n.read) && (
              <button
                onClick={handleMarkAllAsRead}
                className="flex items-center space-x-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:shadow-lg transition-all duration-300 font-medium"
              >
                <CheckCheck className="w-4 h-4" strokeWidth={2.5} />
                <span className="hidden sm:inline">Alle als gelesen</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Benachrichtigungen Liste */}
      {filteredNotifications.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-gray-200">
          <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Bell className="w-10 h-10 text-gray-400" strokeWidth={2} />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            {filter === 'unread' ? 'Keine ungelesenen Benachrichtigungen' : 'Keine Benachrichtigungen'}
          </h3>
          <p className="text-gray-600">
            {filter === 'unread'
              ? 'Du hast alle Benachrichtigungen gelesen'
              : 'Du hast noch keine Benachrichtigungen erhalten'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onMarkAsRead={markAsRead}
              onDelete={handleDelete}
              getIcon={getNotificationIcon}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface NotificationCardProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
  getIcon: (type: NotificationType) => JSX.Element;
}

function NotificationCard({ notification, onMarkAsRead, onDelete, getIcon }: NotificationCardProps) {
  return (
    <div
      className={`relative bg-white rounded-3xl shadow-lg p-6 border-2 transition-all duration-300 hover:shadow-xl ${
        !notification.read ? 'border-primary' : 'border-gray-200'
      }`}
    >
      {!notification.read && (
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-2xl"></div>
      )}

      <div className="relative z-10 flex items-start gap-4">
        {getIcon(notification.type)}

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4 mb-2">
            <h3 className={`text-lg font-bold ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
              {notification.title}
            </h3>
            {!notification.read && (
              <span className="flex-shrink-0 inline-block w-2 h-2 bg-primary rounded-full"></span>
            )}
          </div>

          <p className="text-gray-700 mb-3">
            {notification.message}
          </p>

          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 font-medium">
              {formatDistanceToNow(new Date(notification.created_at), {
                addSuffix: true,
                locale: de,
              })}
            </p>

            <div className="flex items-center gap-2">
              {!notification.read && (
                <button
                  onClick={() => onMarkAsRead(notification.id)}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg transition-colors font-medium text-sm"
                >
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                  <span>Gelesen</span>
                </button>
              )}
              <button
                onClick={() => onDelete(notification.id)}
                className="flex items-center space-x-1 px-3 py-1.5 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg transition-colors font-medium text-sm"
              >
                <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                <span>Löschen</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
