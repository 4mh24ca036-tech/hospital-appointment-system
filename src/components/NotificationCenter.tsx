import React, { useState, useEffect, useCallback } from 'react';
import { Bell, X, Check, Clock, Pill, Calendar, AlertCircle } from 'lucide-react';

interface Notification {
  id: string;
  notification_id?: string; // Keep original for debugging
  type: 'medicine' | 'appointment' | 'general' | 'test';
  title: string;
  message: string;
  created_time: Date;
  is_read: boolean;
  data?: any;
}

interface NotificationCenterProps {
  session: any;
}

export default function NotificationCenter({ session }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [showPopup, setShowPopup] = useState(false);
  const [popupNotification, setPopupNotification] = useState<Notification | null>(null);
  const [shownNotifications, setShownNotifications] = useState<Set<string>>(new Set());

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
      
      if (Notification.permission === 'default') {
        Notification.requestPermission().then((perm) => {
          setPermission(perm);
        });
      }
    }
  }, []);

  // Fetch notifications from backend
  useEffect(() => {
    if (session && session.type === 'patient') {
      fetchNotifications();
      
      // Poll for new notifications every 30 seconds
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [session]);

  // Memory-safe cleanup of shownNotifications on unmount
  useEffect(() => {
    return () => {
      setShownNotifications(new Set());
    };
  }, []);

  const fetchNotifications = async () => {
    if (!session) return;
    
    console.log('[NOTIFICATION CENTER] === FETCH NOTIFICATIONS START ===');
    console.log('[NOTIFICATION CENTER] Session:', session.type, session.id);
    
    try {
      const response = await fetch('/api/notifications', {
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      
      console.log('[NOTIFICATION CENTER] Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('[NOTIFICATION CENTER] Notifications received:', data.length);
        
        const formattedNotifications = data.map((n: any) => {
          console.log('[NOTIFICATION] API notification_id:', n.notification_id);
          console.log('[NOTIFICATION] Mapped id:', n.notification_id);
          
          return {
            id: n.notification_id, // Normalize notification_id to id
            notification_id: n.notification_id, // Keep original for debugging
            ...n,
            created_time: new Date(n.created_time),
            is_read: n.is_read || false
          };
        });
        setNotifications(formattedNotifications);
        setUnreadCount(formattedNotifications.filter((n: Notification) => !n.is_read).length);
        
        console.log('[NOTIFICATION CENTER] Unread count:', formattedNotifications.filter((n: Notification) => !n.is_read).length);
      }
    } catch (err) {
      console.error('[NOTIFICATION CENTER] Failed to fetch notifications:', err);
    }
    
    console.log('[NOTIFICATION CENTER] === FETCH NOTIFICATIONS END ===');
  };

  const markAsRead = async (notificationId: string) => {
    console.log('[NOTIFICATION CENTER] === MARK AS READ START ===');
    console.log('[NOTIFICATION CENTER] Notification ID:', notificationId);
    
    // Defensive check for invalid notification ID
    if (!notificationId || notificationId === undefined || notificationId === null || notificationId === '') {
      console.error('[NOTIFICATION CENTER] Invalid notification ID detected:', notificationId);
      console.error('[NOTIFICATION CENTER] === MARK AS READ ERROR ===');
      return;
    }
    
    console.log('[NOTIFICATION CENTER] API Request Payload:', { notificationId });
    
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      
      console.log('[NOTIFICATION CENTER] API Response status:', response.status);
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
        
        // Remove from shownNotifications when marked as read
        setShownNotifications(prev => {
          const newSet = new Set(prev);
          newSet.delete(notificationId);
          return newSet;
        });
        
        console.log('[NOTIFICATION CENTER] Notification marked as read');
      } else {
        console.error('[NOTIFICATION CENTER] API request failed:', response.status);
      }
    } catch (err) {
      console.error('[NOTIFICATION CENTER] Failed to mark as read:', err);
    }
    
    console.log('[NOTIFICATION CENTER] === MARK AS READ END ===');
  };

  const markAllAsRead = async () => {
    console.log('[NOTIFICATION CENTER] === MARK ALL AS READ START ===');
    
    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      
      console.log('[NOTIFICATION CENTER] API Response status:', response.status);
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => ({ ...n, is_read: true }))
        );
        setUnreadCount(0);
        
        // Clear all shownNotifications when all marked as read
        setShownNotifications(new Set());
        
        console.log('[NOTIFICATION CENTER] All notifications marked as read');
      } else {
        console.error('[NOTIFICATION CENTER] API request failed:', response.status);
      }
    } catch (err) {
      console.error('[NOTIFICATION CENTER] Failed to mark all as read:', err);
    }
    
    console.log('[NOTIFICATION CENTER] === MARK ALL AS READ END ===');
  };

  const dismissNotification = async (notificationId: string) => {
    console.log('[NOTIFICATION CENTER] === DISMISS NOTIFICATION START ===');
    console.log('[NOTIFICATION CENTER] Notification ID:', notificationId);
    
    // Defensive check for invalid notification ID
    if (!notificationId || notificationId === undefined || notificationId === null || notificationId === '') {
      console.error('[NOTIFICATION CENTER] Invalid notification ID detected:', notificationId);
      console.error('[NOTIFICATION CENTER] === DISMISS NOTIFICATION ERROR ===');
      return;
    }
    
    console.log('[NOTIFICATION CENTER] API Request Payload:', { notificationId });
    
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      
      console.log('[NOTIFICATION CENTER] API Response status:', response.status);
      
      if (response.ok) {
        const notification = notifications.find(n => n.id === notificationId);
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        if (notification && !notification.is_read) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
        
        // Remove from shownNotifications when dismissed
        setShownNotifications(prev => {
          const newSet = new Set(prev);
          newSet.delete(notificationId);
          return newSet;
        });
        
        console.log('[NOTIFICATION CENTER] Notification dismissed');
      } else {
        console.error('[NOTIFICATION CENTER] API request failed:', response.status);
      }
    } catch (err) {
      console.error('[NOTIFICATION CENTER] Failed to dismiss notification:', err);
    }
    
    console.log('[NOTIFICATION CENTER] === DISMISS NOTIFICATION END ===');
  };

  const showBrowserNotification = useCallback((notification: Notification) => {
    console.log('[NOTIFICATION CENTER] === SHOW BROWSER NOTIFICATION START ===');
    console.log('[NOTIFICATION CENTER] Permission:', permission);
    console.log('[NOTIFICATION CENTER] Document hidden:', document.hidden);
    console.log('[NOTIFICATION CENTER] Notification:', notification.title);
    
    if (permission === 'granted') {
      console.log('[NOTIFICATION CENTER] Permission granted, showing browser notification');
      
      const browserNotification = new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico',
        tag: notification.id,
        requireInteraction: true,
        silent: false
      });
      
      browserNotification.onclick = () => {
        console.log('[NOTIFICATION CENTER] Browser notification clicked');
        window.focus();
        browserNotification.close();
        setIsOpen(true);
        markAsRead(notification.id);
      };
      
      console.log('[NOTIFICATION CENTER] Browser notification shown successfully');
    } else if (permission === 'default') {
      console.log('[NOTIFICATION CENTER] Permission not granted, requesting permission');
      Notification.requestPermission().then((perm) => {
        setPermission(perm);
        console.log('[NOTIFICATION CENTER] Permission result:', perm);
        if (perm === 'granted') {
          showBrowserNotification(notification);
        }
      });
    } else {
      console.warn('[NOTIFICATION CENTER] Permission denied, cannot show browser notification');
    }
    
    console.log('[NOTIFICATION CENTER] === SHOW BROWSER NOTIFICATION END ===');
  }, [permission, markAsRead]);

  // Show browser notification for new unread notifications
  useEffect(() => {
    const newUnread = notifications.filter(n => !n.is_read);
    newUnread.forEach(notification => {
      // Deduplication: only show notification if not already shown
      if (!shownNotifications.has(notification.id)) {
        console.log('[NOTIFICATION CENTER] Showing new notification:', notification.id);
        showBrowserNotification(notification);
        setShownNotifications(prev => new Set(prev).add(notification.id));
        
        // Show home screen popup for medicine reminders
        if (notification.type === 'medicine' && !showPopup) {
          console.log('[NOTIFICATION CENTER] Showing home screen popup for medicine reminder');
          setPopupNotification(notification);
          setShowPopup(true);
        }
      } else {
        console.log('[NOTIFICATION CENTER] Notification already shown, skipping:', notification.id);
      }
    });
  }, [notifications, showBrowserNotification, showPopup, shownNotifications]);

  const handlePopupAction = async (action: 'taken' | 'later' | 'dismiss') => {
    console.log('[NOTIFICATION CENTER] === POPUP ACTION START ===');
    console.log('[NOTIFICATION CENTER] Action:', action);
    console.log('[NOTIFICATION CENTER] Notification:', popupNotification?.title);
    console.log('[NOTIFICATION CENTER] Notification ID:', popupNotification?.id);
    
    if (!popupNotification) {
      console.error('[NOTIFICATION CENTER] No popup notification found');
      console.error('[NOTIFICATION CENTER] === POPUP ACTION ERROR ===');
      return;
    }
    
    // Defensive check for invalid notification ID
    if (!popupNotification.id || popupNotification.id === undefined || popupNotification.id === null || popupNotification.id === '') {
      console.error('[NOTIFICATION CENTER] Invalid notification ID detected:', popupNotification.id);
      console.error('[NOTIFICATION CENTER] === POPUP ACTION ERROR ===');
      return;
    }
    
    if (action === 'taken') {
      console.log('[NOTIFICATION CENTER] Mark as Taken clicked');
      console.log('[NOTIFICATION CENTER] Notification ID:', popupNotification?.id);
      console.log('[NOTIFICATION CENTER] Reminder ID:', popupNotification?.data?.reminder_id);
      
      // Mark reminder as taken (this will also mark notification as read atomically)
      if (popupNotification.data?.reminder_id) {
        try {
          const response = await fetch(`/api/medicine-reminders/${popupNotification.data.reminder_id}/taken`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${session.id}`
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            console.log('[NOTIFICATION CENTER] Reminder marked as taken in database');
            console.log('[NOTIFICATION CENTER] Notification marked as read:', data.notificationMarkedAsRead);
            console.log('[NOTIFICATION CENTER] Rows matched:', data.rowsMatched);
            console.log('[NOTIFICATION CENTER] Rows changed:', data.rowsChanged);
            
            // Update React state immediately
            setNotifications(prev => 
              prev.map(n => n.id === popupNotification.id ? { ...n, is_read: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
            
            console.log('[UI] Notification removed from active list');
            console.log('[UI] Bell count updated');
          } else {
            console.error('[NOTIFICATION CENTER] Failed to mark reminder as taken');
          }
        } catch (err) {
          console.error('[NOTIFICATION CENTER] Error marking reminder as taken:', err);
        }
      }
      
      console.log('[NOTIFICATION CENTER] Medicine marked as taken');
    } else if (action === 'dismiss') {
      await dismissNotification(popupNotification.id);
      console.log('[NOTIFICATION CENTER] Notification dismissed');
    } else if (action === 'later') {
      // Postpone reminder
      if (popupNotification.data?.reminder_id) {
        try {
          const response = await fetch(`/api/medicine-reminders/${popupNotification.data.reminder_id}/postpone`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${session.id}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ minutes: 10 })
          });
          
          if (response.ok) {
            console.log('[NOTIFICATION CENTER] Reminder postponed by 10 minutes');
          } else {
            console.error('[NOTIFICATION CENTER] Failed to postpone reminder');
          }
        } catch (err) {
          console.error('[NOTIFICATION CENTER] Error postponing reminder:', err);
        }
      }
      
      // Just close popup, notification remains unread
      console.log('[NOTIFICATION CENTER] Remind me later selected');
    }
    
    setShowPopup(false);
    setPopupNotification(null);
    
    console.log('[NOTIFICATION CENTER] === POPUP ACTION END ===');
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'medicine':
        return <Pill className="h-5 w-5 text-blue-600" />;
      case 'appointment':
        return <Calendar className="h-5 w-5 text-emerald-600" />;
      default:
        return <AlertCircle className="h-5 w-5 text-amber-600" />;
    }
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (!session || session.type !== 'patient') {
    return null;
  }

  return (
    <div className="relative">
      {/* Home Screen Popup */}
      {showPopup && popupNotification && (
        <div className="fixed top-4 right-4 z-50 bg-white rounded-xl shadow-2xl border border-blue-200 p-6 max-w-sm animate-in slide-in-from-right duration-300">
          <div className="flex items-start space-x-3">
            <div className="mt-1">
              <Pill className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-slate-900 text-lg">{popupNotification.title}</h4>
              <p className="text-sm text-slate-600 mt-2">{popupNotification.message}</p>
              {popupNotification.data && (
                <div className="mt-3 bg-blue-50 rounded-lg p-3">
                  <p className="text-xs text-blue-800">
                    <strong>Medicine:</strong> {popupNotification.data.medicine_name}<br />
                    <strong>Dosage:</strong> {popupNotification.data.dosage}<br />
                    <strong>Time:</strong> {popupNotification.data.reminder_time}
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={() => handlePopupAction('taken')}
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all"
            >
              Mark as Taken
            </button>
            <button
              onClick={() => handlePopupAction('later')}
              className="flex-1 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-lg transition-all"
            >
              Remind Me Later
            </button>
            <button
              onClick={() => handlePopupAction('dismiss')}
              className="flex-1 py-2 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold uppercase tracking-wider rounded-lg transition-all"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Notification Bell */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors"
        id="notification-bell"
      >
        <Bell className="h-6 w-6 text-slate-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 max-h-96 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Notifications</h3>
            <div className="flex items-center space-x-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                  id="mark-all-read-btn"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-slate-100 rounded"
              >
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto max-h-80">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">No notifications</p>
              </div>
            ) : (
              notifications.map((notification) => {
                console.log('[NOTIFICATION CENTER] Notification Rendered');
                console.log('[NOTIFICATION CENTER] Notification ID:', notification.id);
                console.log('[NOTIFICATION CENTER] Notification Title:', notification.title);
                
                return (
                <div
                  key={notification.id}
                  className={`p-4 border-b border-slate-100 hover:bg-slate-50 transition-colors ${
                    !notification.is_read ? 'bg-blue-50/50' : ''
                  }`}
                  id={`notification-${notification.id}`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="mt-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <p className="text-sm font-semibold text-slate-900">
                          {notification.title}
                        </p>
                        <div className="flex items-center space-x-1 ml-2">
                          {!notification.is_read && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="p-1 hover:bg-blue-100 rounded"
                              title="Mark as read"
                            >
                              <Check className="h-3 w-3 text-blue-600" />
                            </button>
                          )}
                          <button
                            onClick={() => dismissNotification(notification.id)}
                            className="p-1 hover:bg-red-100 rounded"
                            title="Dismiss"
                          >
                            <X className="h-3 w-3 text-red-500" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {notification.message}
                      </p>
                      <div className="flex items-center space-x-1 mt-2">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span className="text-xs text-slate-400">
                          {formatTimestamp(notification.created_time)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
