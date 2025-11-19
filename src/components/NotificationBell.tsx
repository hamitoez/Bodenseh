import { useState, useRef, useEffect } from 'react';
import { Bell, Check, X, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';
import { useNotifications } from '../hooks/useNotifications';
import type { Notification, NotificationType } from '../types/database';

export function NotificationBell() {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markAsRead, deleteNotification } = useNotifications();

  // Debug logging
  useEffect(() => {
    console.log('NotificationBell - unreadCount:', unreadCount);
    console.log('NotificationBell - notifications:', notifications.length);
  }, [unreadCount, notifications]);

  // Nur die letzten 5 Benachrichtigungen anzeigen
  const recentNotifications = notifications.slice(0, 5);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getNotificationIcon = (type: NotificationType) => {
    const iconClass = 'w-5 h-5';
    switch (type) {
      case 'SHIFT_ASSIGNED':
        return <Bell className={`${iconClass} text-blue-600`} strokeWidth={2.5} />;
      case 'SHIFT_REMINDER':
        return <Bell className={`${iconClass} text-orange-600`} strokeWidth={2.5} />;
      case 'SHIFT_CHANGED':
        return <Bell className={`${iconClass} text-yellow-600`} strokeWidth={2.5} />;
      case 'SHIFT_CANCELLED':
        return <X className={`${iconClass} text-red-600`} strokeWidth={2.5} />;
      case 'EMPLOYEE_SICK':
        return <Bell className={`${iconClass} text-red-600`} strokeWidth={2.5} />;
      case 'SHIFT_UNASSIGNED':
        return <Bell className={`${iconClass} text-yellow-600`} strokeWidth={2.5} />;
      default:
        return <Bell className={`${iconClass} text-gray-600`} strokeWidth={2.5} />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          console.log('Bell clicked, current state:', showDropdown);
          setShowDropdown(!showDropdown);
        }}
        className="relative p-2 rounded-xl hover:bg-gray-100 transition-all duration-300"
        aria-label="Benachrichtigungen"
      >
        <Bell className="w-6 h-6 text-gray-700" strokeWidth={2} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse shadow-lg bg-primary">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => {
            console.log('Backdrop clicked');
            setShowDropdown(false);
          }} style={{ backgroundColor: 'transparent' }}></div>
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border-2 border-gray-300 overflow-hidden z-50">
            <div className="absolute -top-2 right-4 w-4 h-4 bg-white border-l-2 border-t-2 border-gray-300 transform rotate-45"></div>
          <div className="bg-secondary px-4 py-3">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold">Benachrichtigungen</h3>
              {unreadCount > 0 && (
                <span className="text-xs text-gray-300 bg-white/10 px-2 py-1 rounded-full">
                  {unreadCount} neu
                </span>
              )}
            </div>
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {recentNotifications.length === 0 ? (
              <div className="p-8 text-center bg-white">
                <Bell className="w-12 h-12 mx-auto mb-3 text-gray-400" strokeWidth={2} />
                <p className="text-gray-700 font-semibold">Keine Benachrichtigungen</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {recentNotifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onMarkAsRead={markAsRead}
                    onDelete={deleteNotification}
                    getIcon={getNotificationIcon}
                  />
                ))}
              </div>
            )}
          </div>

          {recentNotifications.length > 0 && (
            <div className="border-t border-gray-200 p-3 bg-gray-50">
              <button
                onClick={() => {
                  setShowDropdown(false);
                  window.location.href = '/notifications';
                }}
                className="w-full text-center text-sm font-medium text-primary hover:text-primary-dark transition"
              >
                Alle Benachrichtigungen anzeigen
              </button>
            </div>
          )}
        </div>
        </>
      )}
    </div>
  );
}

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
  getIcon: (type: NotificationType) => JSX.Element;
}

function NotificationItem({ notification, onMarkAsRead, onDelete, getIcon }: NotificationItemProps) {
  return (
    <div
      className={`p-4 hover:bg-gray-50 transition-colors bg-white ${
        !notification.read ? 'border-l-4 border-primary' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-1">
          {getIcon(notification.type)}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className={`text-sm font-bold ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
            {notification.title}
          </h4>
          <p className="text-sm text-gray-800 mt-1 line-clamp-2 font-medium">
            {notification.message}
          </p>
          <p className="text-xs text-gray-600 mt-2 font-medium">
            {formatDistanceToNow(new Date(notification.created_at), {
              addSuffix: true,
              locale: de,
            })}
          </p>
        </div>

        <div className="flex items-center gap-1">
          {!notification.read && (
            <button
              onClick={() => onMarkAsRead(notification.id)}
              className="p-1.5 hover:bg-green-100 rounded-lg transition-colors"
              title="Als gelesen markieren"
            >
              <Check className="w-4 h-4 text-green-600" strokeWidth={2.5} />
            </button>
          )}
          <button
            onClick={() => onDelete(notification.id)}
            className="p-1.5 hover:bg-red-100 rounded-lg transition-colors"
            title="Löschen"
          >
            <Trash2 className="w-4 h-4 text-red-600" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
