import { useEffect, useState } from "react";
import API from "../services/api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [message, setMessage] = useState("");

  const fetchNotifications = async () => {
    try {
      const res = await API.get("/notifications");
      setNotifications(res.data.notifications);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load notifications");
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      fetchNotifications();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to mark as read");
    }
  };

  return (
    <div className="page">
      <h1>Notifications</h1>

      {message && <p className="message">{message}</p>}

      {notifications.length === 0 && <p>No notifications yet.</p>}

      <div className="grid">
        {notifications.map((notification) => (
          <div
            className={notification.is_read ? "card read" : "card unread"}
            key={notification.id}
          >
            <h2>{notification.title}</h2>
            <p>{notification.body}</p>
            <p>
              <strong>Type:</strong> {notification.type}
            </p>
            <small>{new Date(notification.created_at).toLocaleString()}</small>

            {!notification.is_read && (
              <button onClick={() => markAsRead(notification.id)}>
                Mark as Read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Notifications;