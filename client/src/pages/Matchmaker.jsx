import { useState } from "react";
import { Sparkles, Check } from "lucide-react";
import { members } from "../data/mockData";

function Matchmaker() {
  const [connectedMembers, setConnectedMembers] = useState([]);
  const [message, setMessage] = useState("");

  const connectMember = (member) => {
    if (connectedMembers.includes(member.id)) return;

    setConnectedMembers([...connectedMembers, member.id]);
    setMessage(`Connection request sent to ${member.name}.`);
  };

  return (
    <main className="main-content">
      <div className="page-title">
        <h1>Matchmaker</h1>
        <p>Smart member recommendations based on skills and goals.</p>
      </div>

      {message && <p className="message">{message}</p>}

      <div className="cards-grid">
        {members.slice(0, 3).map((member, index) => {
          const isConnected = connectedMembers.includes(member.id);

          return (
            <div className="member-card" key={member.id}>
              <div className="score-badge">
                <Sparkles size={16} />
                {92 - index * 8}% match
              </div>

              <div className="member-head">
                <img
                  src={member.image}
                  alt={member.name}
                  className="large-avatar"
                />

                <div>
                  <h3>{member.name}</h3>
                  <p>{member.role}</p>
                </div>
              </div>

              <p className="muted">
                {member.company} · {member.city}
              </p>

              <p>
                <strong>Why match:</strong> Similar interests and matching
                collaboration goals.
              </p>

              <button
                type="button"
                className={isConnected ? "full-btn success-btn" : "full-btn"}
                onClick={() => connectMember(member)}
                disabled={isConnected}
              >
                {isConnected ? (
                  <>
                    <Check size={16} />
                    Request Sent
                  </>
                ) : (
                  "Connect"
                )}
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
}

export default Matchmaker;