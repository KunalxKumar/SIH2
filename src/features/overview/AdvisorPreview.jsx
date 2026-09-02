import { Bot, MessageSquare, ChevronRight } from "lucide-react";

export function AdvisorPreview({ location, setActive }) {
  return (
    <section className="card advisor">
      <div className="advisor-title">
        <div className="ai-icon">
          <Bot size={18} />
        </div>

        <div>
          <small>AI ADVISOR</small>
          <h2>Ask about this location</h2>
        </div>
      </div>

      <p>
        Ask whether travel is safe, what hazards are developing, or how weather
        may affect farming.
      </p>

      <button onClick={() => setActive("ai")}>
        <MessageSquare size={16} />
        <span>
          Will it be safe to travel to {location.name} tomorrow?
        </span>
        <ChevronRight size={16} />
      </button>
    </section>
  );
}
