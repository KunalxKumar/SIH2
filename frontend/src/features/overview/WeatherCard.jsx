'use client';
import { CloudDrizzle, Drop, Wind2, Timer } from "iconsax-react";

export function WeatherCard({ weather }) {
  const summaryText = weather.condition
    ? `${weather.condition} · ${weather.rainfall}% rain probability`
    : weather.rainfall >= 60
    ? `Rain expected · ${weather.rainfall}% probability`
    : weather.rainfall >= 30
    ? `Scattered showers possible · ${weather.rainfall}% probability`
    : weather.rainfall >= 15
    ? `Isolated light rain · ${weather.rainfall}% probability`
    : `Clear to fair skies · ${weather.rainfall}% rain probability`;

  return (
    <section className="weather-panel">
      <div className="panel-heading">
        <div><small className="eyebrow">CURRENT CONDITIONS</small><h2>Weather</h2></div>
        <CloudDrizzle size={22} variant="TwoTone" />
      </div>

      {/* TEMPERATURE */}
      <div className="temp">
        <strong>{weather.temperature}°</strong>
        <span>CELSIUS</span>
      </div>

      <p className="weather-summary">{summaryText}</p>

      {/* WEATHER DETAILS */}
      <div className="weather-list metric-list">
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
