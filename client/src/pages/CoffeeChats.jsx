import { useState } from "react";
import { Check, X, Coffee } from "lucide-react";
import { coffeeChats } from "../data/mockData";

function CoffeeChats() {
  const [incoming, setIncoming] = useState(coffeeChats.incoming);
  const [upcoming, setUpcoming] = useState(coffeeChats.upcoming);
  const [message, setMessage] = useState("");

  const acceptChat = (chatId) => {
    const selectedChat = incoming.find((chat) => chat.id === chatId);

    if (!selectedChat) return;

    setIncoming(incoming.filter((chat) => chat.id !== chatId));

    setUpcoming([
      {
        ...selectedChat,
        status: "Accepted",
      },
      ...upcoming,
    ]);

    setMessage(`${selectedChat.name}'s coffee chat accepted.`);
  };

  const declineChat = (chatId) => {
    const selectedChat = incoming.find((chat) => chat.id === chatId);

    if (!selectedChat) return;

    setIncoming(incoming.filter((chat) => chat.id !== chatId));
    setMessage(`${selectedChat.name}'s coffee chat declined.`);
  };

  return (
    <main className="main-content">
      <div className="page-title">
        <h1>Coffee chats</h1>
        <p>Structured 15/30/45-minute 1:1 meeting sessions.</p>
      </div>

      {message && <p className="message">{message}</p>}

      <section className="section">
        <p className="section-label">Incoming ({incoming.length})</p>

        {incoming.length === 0 && (
          <p className="muted">No incoming coffee chat requests.</p>
        )}

        <div className="meeting-list">
          {incoming.map((chat) => (
            <div className="meeting-card" key={chat.id}>
              <div className="icon-box">
                <Coffee size={20} />
              </div>

              <img src={chat.image} alt={chat.name} className="avatar" />

              <div className="meeting-info">
                <h3>{chat.name}</h3>
                <p>
                  {chat.duration} · {chat.purpose} · "{chat.note}"
                </p>
              </div>

              <div className="meeting-actions">
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => declineChat(chat.id)}
                >
                  <X size={16} />
                  Decline
                </button>

                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => acceptChat(chat.id)}
                >
                  <Check size={16} />
                  Accept
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <p className="section-label">Upcoming ({upcoming.length})</p>

        {upcoming.length === 0 && <p className="muted">No upcoming chats.</p>}

        <div className="meeting-list">
          {upcoming.map((chat) => (
            <div className="meeting-card" key={chat.id}>
              <div className="icon-box">
                <Coffee size={20} />
              </div>

              <img src={chat.image} alt={chat.name} className="avatar" />

              <div className="meeting-info">
                <h3>{chat.name}</h3>
                <p>
                  {chat.duration} · {chat.purpose} · "{chat.note}"
                </p>
              </div>

              <span className="accepted-pill">{chat.status}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default CoffeeChats;