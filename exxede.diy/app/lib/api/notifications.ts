// Notifications API stub for Exxede.diy

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
}

// Mock notifications store
const notifications: Notification[] = [];

// Get all notifications
export function getNotifications(): Notification[] {
  return [...notifications];
}

// Get unread notifications
export function getUnreadNotifications(): Notification[] {
  return notifications.filter((n) => !n.isRead);
}

// Add a new notification
export function addNotification(notification: Omit<Notification, 'id' | 'timestamp' | 'isRead'>): void {
  const newNotification: Notification = {
    ...notification,
    id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date(),
    isRead: false,
  };
  
  notifications.unshift(newNotification);
  
  // Keep only last 50 notifications
  if (notifications.length > 50) {
    notifications.splice(50);
  }
}

// Mark notification as read
export function markNotificationAsRead(notificationId: string): void {
  const notification = notifications.find((n) => n.id === notificationId);
  if (notification) {
    notification.isRead = true;
  }
}

// Mark all notifications as read
export function markAllNotificationsAsRead(): void {
  notifications.forEach((n) => {
    n.isRead = true;
  });
}

// Remove a notification
export function removeNotification(notificationId: string): void {
  const index = notifications.findIndex((n) => n.id === notificationId);
  if (index >= 0) {
    notifications.splice(index, 1);
  }
}

// Clear all notifications
export function clearAllNotifications(): void {
  notifications.splice(0);
}

// Get notification count
export function getNotificationCount(): { total: number; unread: number } {
  return {
    total: notifications.length,
    unread: notifications.filter((n) => !n.isRead).length,
  };
}

// Mark notification as read (alias for consistency)
export function markNotificationRead(notificationId: string): void {
  markNotificationAsRead(notificationId);
}