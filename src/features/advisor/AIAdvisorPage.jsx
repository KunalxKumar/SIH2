import { useState } from "react";
import { Cpu, MessageText, Microphone2, Send2 } from "iconsax-react";
import { playSnick } from "../../utils/sound";

export function AIAdvisorPage({ location, isHistoryOpen, setIsHistoryOpen }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: `I can help interpret weather and hazard conditions for ${location.name}. Ask me about travel, rainfall, landslides, floods or farming.`,
    },
  ]);

  const [input, setInput] = useState("");

  function send(event) {
    event.preventDefault();
    if (!input.trim()) return;

    playSnick(1100);
    const text = input.trim();
    setMessages((currentMessages) => [
      ...currentMessages,
      { role: "user", text },
      {
        role: "assistant",
        text:
          "This is the frontend conversation layer. Connect your team's LLM endpoint here so responses can use live weather, GIS risk scores, forecasts and alerts.",
      },
    ]);
    setInput("");
  }

  const prompts = [
    "Is it safe to travel tomorrow?",
    "Why is landslide risk high?",
    "Should farmers irrigate today?",
  ];

  return (
    <div className="page ai-page">
      {/* INTRO */}
      <div className="intro intro-desktop-only">
        <div>
          <small>DECISION SUPPORT</small>
          <h1>AI Advisor</h1>
          <p>
            Ask natural-language questions and turn meteorological and GIS data
            into decisions.
          </p>
        </div>

        <div className="ai-location">
          <Cpu size={16} variant="TwoTone" />
          {location.name}
        </div>
      </div>

      {/* PREVIOUS CHATS DRAWER & OVERLAY */}
      <div
        className={`chat-history-overlay ${isHistoryOpen ? "show" : ""}`}
        onClick={() => setIsHistoryOpen(false)}
      />
      <aside className={`card chat-history ${isHistoryOpen ? "open" : ""}`}>
        <div className="history-head">
          <h3>Previous Chats</h3>
        </div>
        <div className="history-list">
          {[
            "Rainfall near Dehradun",
            "Flood risks next week",
            "Farming advice for wheat",
            "Is the road to Mussoorie open?",
          ].map((chat, i) => (
            <button
              key={i}
              className="history-item"
              onClick={() => {
                playSnick(900);
                setIsHistoryOpen(false);
              }}
            >
              <MessageText size={16} variant="TwoTone" />
              <span>{chat}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* MAIN CHAT CONVERSATION CONTAINER */}
      <div className="ai-layout">
        <section className="card chat">
          <div className="chat-head">
            <div className="ai-icon big">
              <Cpu size={22} variant="TwoTone" />
            </div>

            <div>
              <b>WeatherGPT Advisor</b>
              <span>Context: {location.name}</span>
            </div>

            <em>Online</em>
          </div>

          {/* MESSAGES */}
          <div className="messages">
            {messages.map((message, index) => (
              <div className={`message ${message.role}`} key={index}>
                <div className="msg-avatar">
                  {message.role === "assistant" ? (
                    <Cpu size={14} variant="TwoTone" />
                  ) : (
                    "You"
                  )}
                </div>
                <p>{message.text}</p>
              </div>
            ))}
          </div>

          {/* QUICK PROMPTS */}
          <div className="prompts">
            {prompts.map((prompt) => (
              <button key={prompt} onClick={() => setInput(prompt)}>
                {prompt}
              </button>
            ))}
          </div>

          {/* CHAT INPUT */}
          <form className="chat-input" onSubmit={send}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about weather, hazards or farming..."
            />
            <button type="button" aria-label="Record voice prompt">
              <Microphone2 size={18} variant="TwoTone" />
            </button>
            <button className="send" type="submit" aria-label="Send message">
              <Send2 size={18} variant="TwoTone" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
