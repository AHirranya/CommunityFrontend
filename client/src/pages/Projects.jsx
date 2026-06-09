import { useState } from "react";
import { Check } from "lucide-react";
import { projects } from "../data/mockData";

function Projects() {
  const [joinedProjects, setJoinedProjects] = useState([]);
  const [message, setMessage] = useState("");

  const joinProject = (project) => {
    if (joinedProjects.includes(project.id)) return;

    setJoinedProjects([...joinedProjects, project.id]);
    setMessage(`You joined "${project.title}".`);
  };

  return (
    <main className="main-content">
      <div className="page-title">
        <h1>Projects</h1>
        <p>Find teammates and collaboration opportunities.</p>
      </div>

      {message && <p className="message">{message}</p>}

      <div className="cards-grid">
        {projects.map((project) => {
          const isJoined = joinedProjects.includes(project.id);

          return (
            <div className="member-card" key={project.id}>
              <h3>{project.title}</h3>
              <p className="muted">{project.description}</p>

              <p>
                <strong>Team size:</strong> {project.size}
              </p>

              <div className="skill-list">
                {project.skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>

              <button
                type="button"
                className={isJoined ? "full-btn success-btn" : "full-btn"}
                onClick={() => joinProject(project)}
                disabled={isJoined}
              >
                {isJoined ? (
                  <>
                    <Check size={16} />
                    Joined
                  </>
                ) : (
                  "Join Project"
                )}
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
}

export default Projects;