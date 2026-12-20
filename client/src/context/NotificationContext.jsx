import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';
import {AuthContext} from './AuthContext';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const {user}=useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const [error,setError]=useState('');

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const response = await api.get('/notifications');
      const list = Array.isArray(response) ? response : response.data || [];
      setNotifications(list);setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    setNotifications([]);setError('');
    if(!user) return;
    fetchNotifications();
    const timer=setInterval(fetchNotifications,30000);
    return()=>clearInterval(timer);
  }, [user?._id]);

  const markAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) {
      setError(err.message);
    }
  };

  const addNotification = (notif) => {
    setNotifications(prev => [{ _id: 'n_' + Date.now(), read: false, createdAt: new Date().toISOString(), ...notif }, ...prev]);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{ notifications, error, unreadCount, markAllAsRead, addNotification, refreshNotifications: fetchNotifications }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => useContext(NotificationContext);
