import { CloudDrizzle, Drop, Wind2, Timer } from "iconsax-react";

export function WeatherCard({ weather }) {
  return (
    <section className="card weather">
      <div className="card-head">
        <div>
          <small>CURRENT CONDITIONS</small>
          <h2>Weather</h2>
        </div>
        <CloudDrizzle size={22} variant="TwoTone" />
      </div>

      {/* TEMPERATURE */}
      <div className="temp">
        <strong>{weather.temperature}°</strong>
        <span>C</span>
      </div>

      <p>Rain expected</p>

      {/* WEATHER DETAILS */}
      <div className="weather-list">
        <div>
          <Drop size={18} variant="TwoTone" />
          <span>Rain probability</span>
          <b>{weather.rainfall}%</b>
        </div>

        <div>
          <Wind2 size={18} variant="TwoTone" />
          <span>Wind</span>
          <b>{weather.wind} km/h</b>
        </div>

        <div>
          <Drop size={18} variant="TwoTone" />
          <span>Humidity</span>
          <b>{weather.humidity}%</b>
        </div>

        <div>
          <Timer size={18} variant="TwoTone" />
          <span>Pressure</span>
          <b>{weather.pressure} hPa</b>
        </div>
      </div>
    </section>
  );
}
