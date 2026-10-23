import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import "./sidebar.css";

function DashboardIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="3.5" y="3.5" width="7.5" height="9" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13" y="3.5" width="7.5" height="5.5" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13" y="11" width="7.5" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3.5" y="14.5" width="7.5" height="6" rx="2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function EntryIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 2.5v3M15 2.5v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M8 11h8M8 14.5h8M8 18h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: DashboardIcon, end: true },
  { to: "/daily-entry", label: "Daily Entry", icon: EntryIcon, end: false },
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!open) return;
      const target = event.target;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="hb-trigger"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={`hb-lines ${open ? "is-open" : ""}`}>
          <span />
          <span />
          <span />
        </span>
      </button>

      <div className={`hb-scrim ${open ? "is-visible" : ""}`} aria-hidden="true" />

      <aside ref={panelRef} className={`hb-panel ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <div className="hb-brand">
          <span className="hb-brand-mark">+</span>
          <div className="hb-brand-text">
            <strong>MedLedger</strong>
            <span>Business Suite</span>
          </div>
        </div>

        <nav className="hb-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `hb-link${isActive ? " is-active" : ""}`}
            >
              <Icon className="hb-icon" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hb-footer">
          <svg className="hb-pulse" viewBox="0 0 120 24" aria-hidden="true">
            <polyline points="0,12 24,12 32,3 40,21 48,12 120,12" />
          </svg>
          <span>System healthy</span>
        </div>
      </aside>
    </>
  );
}
