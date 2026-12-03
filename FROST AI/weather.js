(() => {
  "use strict";
  const PREF_KEY = "frostgpt_weather_preferences_v1";
  const defaults = { mode: "current", unit: "fahrenheit" };
  let preferences = { ...defaults };
  let coordinates = null;
  let cached = null;
  let cachedAt = 0;
  const byId = id => document.getElementById(id);
  const status = message => { const el = byId("weatherLocationStatus"); if (el) el.textContent = message; };
  const readPreferences = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
      preferences = {
        mode: ["off", "current", "today", "7day"].includes(saved.mode) ? saved.mode : defaults.mode,
        unit: saved.unit === "celsius" ? "celsius" : "fahrenheit"
      };
    } catch { preferences = { ...defaults }; }
  };
  const savePreferences = () => {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(preferences)); }
    catch (error) { console.warn("FROSTGPT: Weather preferences could not be saved.", error); }
  };
  const cToF = c => (c * 9 / 5) + 32;
  const formatTemp = c => {
    const value = preferences.unit === "fahrenheit" ? cToF(c) : c;
    return Math.round(value) + (preferences.unit === "fahrenheit" ? "°F" : "°C");
  };
  const weatherDescription = code => ({
    0:"clear sky",1:"mainly clear",2:"partly cloudy",3:"overcast",
    45:"fog",48:"freezing fog",51:"light drizzle",53:"drizzle",55:"heavy drizzle",
    56:"light freezing drizzle",57:"freezing drizzle",61:"light rain",63:"rain",65:"heavy rain",
    66:"light freezing rain",67:"freezing rain",71:"light snow",73:"snow",75:"heavy snow",
    77:"snow grains",80:"light rain showers",81:"rain showers",82:"heavy rain showers",
    85:"light snow showers",86:"heavy snow showers",95:"thunderstorm",96:"thunderstorm with hail",
    99:"severe thunderstorm with hail"
  })[code] || "conditions unavailable";
  async function requestLocation() {
    if (!navigator.geolocation) throw new Error("This browser does not support location access.");
    status("Waiting for your location permission…");
    const position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
      resolve,
      error => reject(new Error(error.code === 1 ? "Location permission was denied. You can allow it in your browser's site settings." : error.code === 2 ? "Your location could not be determined. Try again or check your device location settings." : "Location request timed out. Please try again.")),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
    ));
    coordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    cached = null;
    status("Location access enabled for this page. Your coordinates are kept in memory, not saved to your account.");
    return coordinates;
  }
  async function fetchWeather() {
    if (!coordinates) throw new Error("Enable location access first.");
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      temperature_unit: "celsius",
      wind_speed_unit: "kmh",
      timezone: "auto",
      forecast_days: "7"
    }).toString();
    const response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("The weather service is unavailable right now.");
    return response.json();
  }
  async function getContext() {
    if (preferences.mode === "off") return "";
    if (!coordinates) return "";
    try {
      if (!cached || Date.now() - cachedAt > 10 * 60 * 1000) {
        cached = await fetchWeather();
        cachedAt = Date.now();
      }
      const current = cached.current || {};
      const daily = cached.daily || {};
      const lines = [
        "LOCAL WEATHER CONTEXT (use only if relevant; it may be approximate):",
        "Current temperature: " + formatTemp(current.temperature_2m),
        "Feels like: " + formatTemp(current.apparent_temperature),
        "Conditions: " + weatherDescription(current.weather_code),
        "Humidity: " + current.relative_humidity_2m + "%",
        "Wind: " + Math.round(current.wind_speed_10m) + " km/h",
        "Precipitation: " + current.precipitation + " mm"
      ];
      if (preferences.mode === "today" || preferences.mode === "7day") {
        const count = preferences.mode === "today" ? 1 : 7;
        lines.push("LOCAL FORECAST:");
        for (let i = 0; i < Math.min(count, daily.time?.length || 0); i++) {
          lines.push(
            daily.time[i] + ": " + weatherDescription(daily.weather_code[i]) +
            ", high " + formatTemp(daily.temperature_2m_max[i]) +
            ", low " + formatTemp(daily.temperature_2m_min[i]) +
            ", precipitation chance " + (daily.precipitation_probability_max?.[i] ?? "unknown") + "%"
          );
        }
      }
      return lines.join("\n");
    } catch (error) {
      console.warn("FROSTGPT: Weather context unavailable.", error);
      status(error.message || "Weather data is temporarily unavailable.");
      return "";
    }
  }
  function init() {
    readPreferences();
    const mode = byId("settingWeatherMode");
    const unit = byId("settingTemperatureUnit");
    if (mode) mode.value = preferences.mode;
    if (unit) unit.value = preferences.unit;
    mode?.addEventListener("change", () => {
      preferences.mode = mode.value;
      savePreferences();
    });
    unit?.addEventListener("change", () => {
      preferences.unit = unit.value;
      savePreferences();
      cached = null;
    });
    byId("enableWeatherLocation")?.addEventListener("click", async () => {
      try { await requestLocation(); }
      catch (error) { status(error.message); }
    });
    byId("forgetWeatherLocation")?.addEventListener("click", () => {
      coordinates = null;
      cached = null;
      cachedAt = 0;
      status("Location access is off. FROSTGPT will not attach local weather to messages.");
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
  window.FROSTGPTWeather = { getContext };
})();