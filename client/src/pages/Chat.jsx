import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../services/api";

function Chat() {
  const { userId } = useParams();
  const savedUser = JSON.parse(localStorage.getItem("user") || "{}");

  const [messages, setMessages] = useState([]);
  const [profile, setProfile] = useState(null);
  const [body, setBody] = useState("");
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");

  const fetchMessages = async () => {
    try {
      const res = await API.get(`/messages/${userId}`);
      setMessages(res.data.messages);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load messages");
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await API.get(`/profile/${userId}`);
      setProfile(res.data.profile);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    fetchMessages();
    fetchProfile();
  }, [userId]);

  const sendMessage = async (e) => {
    e.preventDefault();

    try {
      let fileUrl = null;

      if (file) {
        const formData = new FormData();
        formData.append("file", file);

        const uploadRes = await API.post("/upload", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        fileUrl = uploadRes.data.file_url;
      }

      await API.post(`/messages/${userId}`, {
        body,
        file_url: fileUrl,
      });

      setBody("");
      setFile(null);
      setMessage("");
      fetchMessages();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to send message");
    }
  };

  return (
    <div className="page">
      <h1>Chat with {profile?.name || "User"}</h1>

      {message && <p className="message error">{message}</p>}

      <div className="chat-box">
        {messages.map((msg) => (
          <div
            className={
              msg.sender_id === savedUser.id ? "chat-message mine" : "chat-message"
            }
            key={msg.id}
          >
            {msg.body && <p>{msg.body}</p>}

            {msg.file_url && (
              <a href={msg.file_url} target="_blank" rel="noreferrer">
                View File
              </a>
            )}

            <small>
              {msg.is_read ? "Read" : "Sent"} •{" "}
              {new Date(msg.created_at).toLocaleString()}
            </small>
          </div>
        ))}
      </div>

      <form className="chat-form" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder="Type message..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />

        <input type="file" onChange={(e) => setFile(e.target.files[0])} />

        <button type="submit">Send</button>
      </form>
    </div>
  );
}

export default Chat;