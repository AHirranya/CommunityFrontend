import { useState } from "react";
import { X } from "lucide-react";
import { opportunities } from "../data/mockData";

function Opportunities() {
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);

  const openDetails = (item) => {
    setSelectedOpportunity(item);
  };

  const closeDetails = () => {
    setSelectedOpportunity(null);
  };

  return (
    <main className="main-content">
      <div className="page-title">
        <h1>Opportunities</h1>
        <p>Internships, collaborations, startup roles, and mentorship openings.</p>
      </div>

      <div className="cards-grid">
        {opportunities.map((item) => (
          <div className="member-card" key={item.id}>
            <h3>{item.title}</h3>
            <p>{item.company}</p>
            <span className="accepted-pill">{item.type}</span>

            <button
              type="button"
              className="full-btn"
              onClick={() => openDetails(item)}
            >
              View Details
            </button>
          </div>
        ))}
      </div>

      {selectedOpportunity && (
        <div className="modal-overlay">
          <div className="details-modal">
            <button type="button" className="modal-close" onClick={closeDetails}>
              <X size={18} />
            </button>

            <h2>{selectedOpportunity.title}</h2>
            <p className="muted">{selectedOpportunity.company}</p>

            <span className="accepted-pill">{selectedOpportunity.type}</span>

            <div className="details-content">
              <p>
                This opportunity is suitable for students and community members
                who want to grow through real networking, mentorship, and
                collaboration.
              </p>

              <p>
                <strong>Recommended action:</strong> Contact the organizer or
                request an introduction through the platform.
              </p>
            </div>

            <button type="button" className="full-btn" onClick={closeDetails}>
              Close Details
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default Opportunities;