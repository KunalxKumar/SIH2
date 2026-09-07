'use client';
import { useState, useEffect } from "react";
import { Calendar, Activity, InfoCircle } from "iconsax-react";
import { climateMonths, climateMetrics } from "../../data/demoData";

export function ClimatePage({ location }) {
  const [climateData, setClimateData] = useState({
    months: climateMonths.map(([m, val]) => [m, val, val * 5]),
    metrics: climateMetrics,
    isLive: false,
  });

  useEffect(() => {
    let isMounted = true;
    async function loadHistoricalClimate() {
      try {
        const lat = location.lat || 30.3165;
        const lon = location.lon || 78.0322;
        const currentYear = new Date().getFullYear();
        const observedYear = currentYear - 1;
        const res = await fetch(
          `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${observedYear}-01-01&end_date=${observedYear}-12-31&daily=precipitation_sum&timezone=auto`
        );
        if (!res.ok) return;
        const data = await res.json();
        const times = data?.daily?.time || [];
        const precips = data?.daily?.precipitation_sum || [];
        if (precips.length === 0) return;

        const monthSums = {};
        let totalRain = 0;
        let extremeDays = 0;

        for (let i = 0; i < times.length; i++) {
          const m = times[i].slice(5, 7);
          const p = precips[i] || 0;
          monthSums[m] = (monthSums[m] || 0) + p;
          totalRain += p;
          if (p > 50) extremeDays++;
        }

        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const maxMonth = Math.max(...Object.values(monthSums), 1);
        const dynamicMonths = monthNames.map((name, idx) => {
          const mKey = String(idx + 1).padStart(2, "0");
          const mm = monthSums[mKey] || 0;
          const pct = Math.max(6, Math.round((mm / maxMonth) * 100));
          return [name, pct, Math.round(mm)];
        });

        const monsoonSum = (monthSums["06"] || 0) + (monthSums["07"] || 0) + (monthSums["08"] || 0) + (monthSums["09"] || 0);
        const monsoonShare = Math.round((monsoonSum / Math.max(1, totalRain)) * 100);

        if (isMounted) {
          setClimateData({
            months: dynamicMonths,
            metrics: [
              ["Annual rainfall", Math.round(totalRain).toLocaleString(), "mm/yr", "Open-Meteo ERA5 Reanalysis"],
              ["Rainfall extremes", String(extremeDays), "days", "above 50 mm/day threshold"],
              ["Monsoon share", `${monsoonShare}%`, "annual volume", "June–September concentration"],
            ],
            isLive: true,
            year: observedYear,
          });
        }
      } catch (err) {
        console.warn("Historical climate fetch notice:", err);
      }
    }

    loadHistoricalClimate();
    return () => {
      isMounted = false;
    };
  }, [location.lat, location.lon]);

  return (
    <div className="page">
      {/* INTRO */}
      <div className="intro">
        <div>
          <small>HISTORICAL INTELLIGENCE</small>
          <h1>Climate analysis</h1>
          <p>
            Historical ERA5 reanalysis and precipitation baselines for {location.name}.
          </p>
        </div>

        <div className="location-pill">
          <Calendar size={16} variant="TwoTone" />
          {location.name} {climateData.isLive ? "· LIVE ARCHIVE" : ""}
        </div>
      </div>

      {/* METRICS */}
      <div className="metric-grid">
        {climateData.metrics.map(([label, value, unit, description]) => (
          <div className="card metric" key={label}>
            <span>{label}</span>
            <strong>
              {value}
              <small>{unit}</small>
            </strong>
            <b>{description}</b>
          </div>
        ))}
      </div>

      {/* CLIMATE CHART */}
      <section className="card climate-chart">
        <div className="card-head">
          <div>
            <small>RAINFALL PATTERN ({climateData.year || new Date().getFullYear() - 1} OBSERVED)</small>
            <h2>Monthly precipitation distribution</h2>
          </div>
          <Activity size={20} variant="TwoTone" />
        </div>

        <div className="chart">
          {climateData.months.map(([month, pctHeight, mm]) => (
            <div key={month} title={`${month}: ${mm ? mm + " mm" : pctHeight + "%"}`}>
              <i
                style={{
                  height: `${pctHeight}%`,
                }}
              />
              <span>{month}</span>
            </div>
          ))}
        </div>
      </section>

      {/* INSIGHTS */}
      <div className="insight-grid">
        <div className="card insight">
          <small>MONSOON SIGNATURE</small>
          <h3>Seasonal concentration</h3>
          <p>
            Historical data indicates heavy rainfall is intensely clustered between June and September.
            This steep seasonality is the primary driver of regional landslide saturation and flash flood triggers.
          </p>
        </div>

        <div className="card insight">
          <small>HYDRO-MET CLASSIFICATION</small>
          <h3>Terrain exposure</h3>
          <p>
            Orographic lift across the Himalayan foothills produces localized precipitation anomalies.
            Catchment basins require continuous percentile benchmarking against historical rain records.
          </p>
        </div>
      </div>
    </div>
  );
}
