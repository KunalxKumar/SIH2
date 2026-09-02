import { CloudRain, Droplets, Wind, Gauge } from "lucide-react";

export function WeatherCard({ weather }) {
  return (
    <section className="card weather">
      <div className="card-head">
        <div>
          <small>CURRENT CONDITIONS</small>
          <h2>Weather</h2>
        </div>
        <CloudRain size={20} />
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
          <Droplets />
          <span>Rain probability</span>
          <b>{weather.rainfall}%</b>
        </div>

        <div>
          <Wind />
          <span>Wind</span>
          <b>{weather.wind} km/h</b>
        </div>

        <div>
          <Droplets />
          <span>Humidity</span>
          <b>{weather.humidity}%</b>
        </div>

        <div>
          <Gauge />
          <span>Pressure</span>
          <b>{weather.pressure} hPa</b>
        </div>
      </div>
    </section>
  );
}
