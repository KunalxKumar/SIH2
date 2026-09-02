import { useState } from "react";
import { Microphone2 } from "iconsax-react";
import { playSnick, playPop } from "../../utils/sound";

export function LoginPage({ onLogin }) {
  const [listening, setListening] = useState(false);

  function handleLogin() {
    if (listening) return;
    playSnick(850);
    setListening(true);
    // Simulate speech detection delay
    setTimeout(() => {
      playPop(640);
      onLogin();
    }, 2000);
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
