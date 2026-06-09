import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import {
  Users,
  Sparkles,
  MessageSquare,
  Coffee,
  Briefcase,
  Megaphone,
  UserCircle,
  LogOut,
} from "lucide-react";

import Members from "./pages/Members";
import Matchmaker from "./pages/Matchmaker";
import Messages from "./pages/Messages";
import CoffeeChats from "./pages/CoffeeChats";
import Projects from "./pages/Projects";
import Opportunities from "./pages/Opportunities";
import Profile from "./pages/Profile";

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-logo"></div>
        <h2>Loop</h2>
      </div>

      <nav className="side-nav">
        <NavLink to="/members">
          <Users size={18} />
          Members
        </NavLink>

        <NavLink to="/matchmaker">
          <Sparkles size={18} />
          Matchmaker
        </NavLink>

        <NavLink to="/messages">
          <MessageSquare size={18} />
          Messages
        </NavLink>

        <NavLink to="/coffee-chats">
          <Coffee size={18} />
          Coffee chats
        </NavLink>

        <NavLink to="/projects">
          <Briefcase size={18} />
          Projects
        </NavLink>

        <NavLink to="/opportunities">
          <Megaphone size={18} />
          Opportunities
        </NavLink>
      </nav>

      <div className="bottom-nav">
        <NavLink to="/profile">
          <UserCircle size={18} />
          My profile
        </NavLink>

        <button type="button">
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </aside>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar />

        <Routes>
          <Route path="/" element={<Navigate to="/members" />} />
          <Route path="/members" element={<Members />} />
          <Route path="/matchmaker" element={<Matchmaker />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/coffee-chats" element={<CoffeeChats />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/opportunities" element={<Opportunities />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;