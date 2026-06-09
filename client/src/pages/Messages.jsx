import { useState } from "react";
import { Send } from "lucide-react";
import { members } from "../data/mockData";

function Messages() {
  const [selectedMember, setSelectedMember] = useState(members[0]);

  const [chatMessages, setChatMessages] = useState([
    {
      id: 1,
      sender: "other",
      text: "Hi, can we connect for a project idea?",
    },
    {
      id: 2,
      sender: "me",
      text: "Yes, let’s schedule a coffee chat.",
    },
    {
      id: 3,
      sender: "other",
      text: "Great, I’ll send a 30 minute request.",
    },
  ]);

  const [messageText, setMessageText] = useState("");

  const openChat = (member) => {
    setSelectedMember(member);

    setChatMessages([
      {
        id: 1,
        sender: "other",
        text: `Hey, I am ${member.name}. Let’s discuss this.`,
      },
      {
        id: 2,
        sender: "me",
        text: "Sure, tell me more.",
      },
    ]);
  };

  const sendMessage = (e) => {
    e.preventDefault();

    if (!messageText.trim()) return;

    const newMessage = {
      id: Date.now(),
      sender: "me",
      text: messageText,
    };

    setChatMessages([...chatMessages, newMessage]);
    setMessageText("");
  };

  return (
    <main className="main-content">
      <div className="page-title">
        <h1>Messages</h1>
        <p>Private 1:1 conversations with accepted connections.</p>
      </div>

      <div className="message-layout">
        <div className="chat-list">
          {members.map((member) => (
            <div
              className={
                selectedMember.id === member.id
                  ? "chat-person active-chat"
                  : "chat-person"
              }
              key={member.id}
              onClick={() => openChat(member)}
            >
              <img src={member.image} alt={member.name} />

              <div>
                <h4>{member.name}</h4>
                <p>Hey, let’s discuss this.</p>
              </div>
            </div>
          ))}
        </div>

        <div className="chat-window">
          <div className="chat-top">
            <img src={selectedMember.image} alt={selectedMember.name} />

            <div>
              <h3>{selectedMember.name}</h3>
              <p>Online now</p>
            </div>
          </div>

          <div className="chat-body">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={msg.sender === "me" ? "bubble mine" : "bubble"}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <form className="chat-input" onSubmit={sendMessage}>
            <input
              placeholder="Type a message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
            />

            <button type="submit">
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default Messages;