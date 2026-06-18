const API_KEY = "ee4e62e680a54e078d0afa4eae1c23f5";
const CITIES_LIST = [
"Coimbatore","Chennai","Madurai","Trichy","Salem","Tirunelveli",
"Erode","Vellore","Thoothukudi","Thanjavur","Dindigul","Karur",
"Kanchipuram","Nagercoil","Cuddalore","Namakkal","Dharmapuri",
"Virudhunagar","Sivakasi","Kumbakonam","Pollachi","Ooty",
"Mayiladuthurai","Bangalore"
];
const weatherIcons = {
"clear sky":"☀️","few clouds":"🌤️","scattered clouds":"⛅","broken clouds":"☁️","overcast clouds":"☁️",
"light rain":"🌦️","moderate rain":"🌧️","heavy rain":"🌧️","thunderstorm":"⛈️","snow":"❄️",
"mist":"🌫️","haze":"🌫️","fog":"🌫️","drizzle":"🌦️"
};
const getWeatherIcon = (desc) => weatherIcons[desc.toLowerCase()] || "🌡️";
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locateBtn = document.getElementById("locateBtn");
const cityGrid = document.getElementById("cityGrid");
const weatherCity = document.getElementById("weatherCity");
const tempValue = document.getElementById("tempValue");
const weatherDesc = document.getElementById("weatherDesc");
const weatherIcon = document.getElementById("weatherIcon");
const essentialsBlock = document.getElementById("essentialsBlock");
const forecastContainer = document.getElementById("forecastContainer");
const aqiLabel = document.getElementById("aqiLabel");
const aqiFillBar = document.getElementById("aqiFillBar");
const aqiMessage = document.getElementById("aqiMessage");
const map = L.map('map').setView([11.0, 78.6], 6);
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
attribution: '&copy; OpenStreetMap & CARTO',
subdomains: 'abcd', maxZoom: 18
}).addTo(map);
const markerIcon = L.divIcon({
  html: `
    <div style="
      background: transparent;
      font-size: 36px;
      line-height: 1;
      filter: drop-shadow(0 0 8px #22d3ee) drop-shadow(0 0 18px #8b5cf6);
      animation: floatPin 2s ease-in-out infinite;
      display: flex;
      align-items: center;
      justify-content: center;
    ">📌</div>
    <style>
      @keyframes floatPin {
        0%, 100% { transform: translateY(0px); filter: drop-shadow(0 0 8px #22d3ee) drop-shadow(0 0 18px #8b5cf6); }
        50%       { transform: translateY(-6px); filter: drop-shadow(0 0 16px #22d3ee) drop-shadow(0 0 30px #a78bfa); }
      }
    </style>
  `,
  className: "",
  iconSize: [40, 40],
  iconAnchor: [20, 38]
});
let marker = L.marker([11.0,78.6], {icon: markerIcon}).addTo(map);
map.on('click', (e) => fetchByCoords(e.latlng.lat, e.latlng.lng));
function buildCityGrid() {
cityGrid.innerHTML = "";
CITIES_LIST.forEach(city => {
const btn = document.createElement("div");
btn.className = "city-btn";
btn.textContent = city;
btn.onclick = () => {
document.querySelectorAll(".city-btn").forEach(c => c.classList.remove("active"));
btn.classList.add("active");
cityInput.value = city;
fetchWeatherByCity(city);
};
cityGrid.appendChild(btn);
});
}
buildCityGrid();
async function fetchWeatherByCity(city) {
if (!city) return;
setMainLoading();
try {
const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
const data = await res.json();
if (data.cod === 200) {
updateMainWeather(data);
await fetchForecast(city);
await fetchAirQuality(data.coord.lat, data.coord.lon);
moveMap(data.coord.lat, data.coord.lon, data.name);
} else {
showWeatherError("city not found");
}
} catch(e) { showWeatherError("connection error"); }
}
async function fetchByCoords(lat, lon) {
setMainLoading();
try {
const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
const data = await res.json();
if (data.cod === 200) {
updateMainWeather(data);
cityInput.value = data.name;
await fetchForecast(data.name);
await fetchAirQuality(lat, lon);
moveMap(lat, lon, data.name);
} else {
showWeatherError("location error");
}
} catch(e) { showWeatherError("map error"); }
}
function updateMainWeather(d) {
const temp = d.main.temp.toFixed(1);
const descText = d.weather[0].description;
const iconEm = getWeatherIcon(descText);
weatherCity.innerText = `${d.name}, ${d.sys.country}`;
tempValue.innerText = `${temp}°C`;
weatherDesc.innerText = descText;
weatherIcon.innerText = iconEm;
const feels = d.main.feels_like.toFixed(1);
const humidity = d.main.humidity;
const wind = d.wind?.speed?.toFixed(1) || "0";
essentialsBlock.innerHTML = `
<div class="stat-bubble">🌡️ feels ${feels}°C</div>
<div class="stat-bubble">💧 humidity ${humidity}%</div>
<div class="stat-bubble">💨 wind ${wind} m/s</div>
`;
}
async function fetchForecast(city) {
const res = await fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
const data = await res.json();
if (data.list) {
let html = "";
for (let i = 0; i < 5; i++) {
const f = data.list[i];
const dt = new Date(f.dt * 1000);
const timeLabel = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const dayLabel = dt.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const iconEm = getWeatherIcon(f.weather[0].description);
html += `
<div class="forecast-item">
<div class="forecast-hour">${dayLabel} ${timeLabel}</div>
<div style="font-size: 2rem;">${iconEm}</div>
<div class="forecast-deg">${f.main.temp.toFixed(1)}°C</div>
<div style="font-size:0.65rem; color:#94a3b8;">${f.weather[0].description}</div>
</div>
`;
}
forecastContainer.innerHTML = html;
} else {
forecastContainer.innerHTML = "<div class='loading-spinner'>unavailable</div>";
}
}
async function fetchAirQuality(lat, lon) {
try {
const res = await fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`);
const data = await res.json();
const aqi = data.list[0].main.aqi;
const levelNames = ["", "Excellent", "Fair", "Moderate", "Poor", "Hazardous"];
const widths = ["", "20%", "40%", "60%", "80%", "100%"];
const colors = ["", "#22d3ee", "#3b82f6", "#facc15", "#fb923c", "#ef4444"];
aqiLabel.innerText = levelNames[aqi] || "Moderate";
aqiFillBar.style.width = widths[aqi];
aqiFillBar.style.background = colors[aqi] || "#22d3ee";
aqiMessage.innerText = `Air quality: ${levelNames[aqi]} · real-time status`;
} catch(e) {
aqiLabel.innerText = "Unavailable";
aqiFillBar.style.width = "0%";
aqiMessage.innerText = "air data pending";
}
}
function moveMap(lat, lon, name) {
map.setView([lat, lon], 10);
marker.setLatLng([lat, lon]);
marker.bindPopup(`<b style="color:#0f172a;">${name}</b>`).openPopup();
}
function setMainLoading() {
tempValue.innerText = "--°C";
weatherCity.innerText = "updating...";
weatherDesc.innerText = "fetching nowcast";
weatherIcon.innerText = "🌐";
essentialsBlock.innerHTML = `<div class="stat-bubble">🌀 loading</div>`;
}
function showWeatherError(msg) {
weatherCity.innerText = "⚠️ error";
weatherDesc.innerText = msg;
tempValue.innerText = "--°C";
weatherIcon.innerText = "🌩️";
}
locateBtn.onclick = () => {
const locDiv = document.getElementById("locationWeather");
locDiv.innerHTML = `<div class="loading-spinner"><div class="dot-spin"></div> detecting location...</div>`;
navigator.geolocation.getCurrentPosition(async (pos) => {
const lat = pos.coords.latitude, lon = pos.coords.longitude;
try {
const resp = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
const data = await resp.json();
const iconEm = getWeatherIcon(data.weather[0].description);
locDiv.innerHTML = `
<div class="loc-card">
<div><strong>📍 ${data.name}</strong><br>${data.main.temp.toFixed(1)}°C · ${data.weather[0].description}</div>
<div style="font-size:2rem;">${iconEm}</div>
</div>
`;
fetchByCoords(lat, lon);
} catch(e) { locDiv.innerHTML = `<div class="loc-card">⚠️ location error</div>`; }
}, () => {
locDiv.innerHTML = `<div class="loc-card">📍 permission denied</div>`;
});
};
searchBtn.onclick = () => { if(cityInput.value.trim()) fetchWeatherByCity(cityInput.value.trim()); };
cityInput.addEventListener("keypress", (e) => { if(e.key === "Enter") fetchWeatherByCity(cityInput.value.trim()); });
fetchWeatherByCity("Coimbatore");