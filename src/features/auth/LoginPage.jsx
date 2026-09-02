import { useState } from "react";
import { Microphone2 } from "iconsax-react";

export function LoginPage({ onLogin }) {
  const [listening, setListening] = useState(false);

  function handleLogin() {
    if (listening) return;
    setListening(true);
    // Simulate speech detection delay
    setTimeout(() => {
      onLogin();
    }, 2500);
  }

  return (
    <div className="login-screen">
      <div className="login-content">
        <h2 className="login-text-en">Please speak in your language</h2>

        <button
          className={`mic-button ${listening ? "listening" : ""}`}
          onClick={handleLogin}
          aria-label="Speak to login"
        >
          <Microphone2 size={54} variant="TwoTone" className="mic-icon" />
          <div className="pulse-ring"></div>
        </button>

        <h2 className="login-text-hi">कृपया अपनी भाषा में बोलें</h2>

        {listening && (
          <p className="status-text">Listening & detecting language...</p>
        )}
      </div>
    </div>
  );
}
