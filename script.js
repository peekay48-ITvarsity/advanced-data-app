
// =====================================
// DATAFLOW ADVANCED FETCH APPLICATION
// =====================================

// API URLS
const USERS_API =
    "https://jsonplaceholder.typicode.com/users";

const GEO_API =
    "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";

// =====================================
// DOM ELEMENTS
// =====================================

const userTable = document.getElementById("userTable");

const searchInput = document.getElementById("searchInput");

const cityFilter = document.getElementById("cityFilter");

const sortFilter = document.getElementById("sortFilter");

const resultsCount = document.getElementById("resultsCount");

const totalUsers = document.getElementById("totalUsers");

const activeUsers = document.getElementById("activeUsers");

const temperature = document.getElementById("temperature");

const weatherSummary = document.getElementById("weatherSummary");

const lastUpdated = document.getElementById("lastUpdated");

const weatherStatus = document.getElementById("weatherStatus");

// =====================================
// APPLICATION STATE
// =====================================

let users = [];
let selectedCity = "Durban";

// =====================================
// HELPER: UPDATE TIME
// =====================================

function updateTime() {
    lastUpdated.textContent =
        new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
}

// =====================================
// FETCH USERS FROM API
// =====================================

async function fetchUsers() {

    userTable.textContent = "";

    const loadingRow = document.createElement("tr");
    const loadingCell = document.createElement("td");

    loadingCell.colSpan = 5;
    loadingCell.textContent = "Fetching user data...";

    loadingRow.appendChild(loadingCell);
    userTable.appendChild(loadingRow);

    try {

        const response = await fetch(USERS_API);

        if (!response.ok) {
            throw new Error("Unable to retrieve user data.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid API response.");
        }

        users = data;

        populateCityFilter();

        displayUsers();

        totalUsers.textContent = users.length;

        activeUsers.textContent = users.length;

        updateTime();

    } catch (error) {

        userTable.textContent = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = error.message;

        row.appendChild(cell);
        userTable.appendChild(row);

        resultsCount.textContent = "Unable to load records.";

        console.error("Users API error:", error);

    }
}

// =====================================
// POPULATE CITY FILTER
// =====================================

function populateCityFilter() {

    cityFilter.replaceChildren();

    const allOption = document.createElement("option");

    allOption.value = "all";
    allOption.textContent = "All Cities";

    cityFilter.appendChild(allOption);

    const cities = [...new Set(
        users.map(user => user.address.city)
    )].sort();

    cities.forEach(city => {

        const option = document.createElement("option");

        option.value = city;
        option.textContent = city;

        cityFilter.appendChild(option);

    });
}

// =====================================
// DISPLAY USERS
// =====================================

function displayUsers() {

    userTable.replaceChildren();

    let filteredUsers = [...users];

    // SEARCH FILTER

    const searchTerm = searchInput.value
        .trim()
        .toLowerCase();

    if (searchTerm) {

        filteredUsers = filteredUsers.filter(user => {

            return (
                user.name.toLowerCase().includes(searchTerm) ||
                user.email.toLowerCase().includes(searchTerm) ||
                user.address.city.toLowerCase().includes(searchTerm) ||
                user.company.name.toLowerCase().includes(searchTerm)
            );

        });

    }

    // CITY FILTER

    const selected = cityFilter.value;

    if (selected !== "all") {

        filteredUsers = filteredUsers.filter(user =>
            user.address.city === selected
        );

    }

    // SORT FILTER

    if (sortFilter.value === "name") {

        filteredUsers.sort((a, b) =>
            a.name.localeCompare(b.name)
        );

    } else if (sortFilter.value === "name-desc") {

        filteredUsers.sort((a, b) =>
            b.name.localeCompare(a.name)
        );

    }

    // NO RESULTS

    if (filteredUsers.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "No matching users found.";

        row.appendChild(cell);
        userTable.appendChild(row);

    }

    // CREATE USER ROWS

    filteredUsers.forEach(user => {

        const row = document.createElement("tr");

        const name = document.createElement("td");
        name.textContent = user.name;
        name.className = "user-name";

        const email = document.createElement("td");
        email.textContent = user.email;

        const city = document.createElement("td");
        city.textContent = user.address.city;

        const company = document.createElement("td");
        company.textContent = user.company.name;

        const website = document.createElement("td");

        const link = document.createElement("a");

        const safeWebsite = user.website.replace(/^https?:\/\//i, "");

        link.href = "https://" + safeWebsite;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = user.website;

        website.appendChild(link);

        row.append(
            name,
            email,
            city,
            company,
            website
        );

        userTable.appendChild(row);

    });

    resultsCount.textContent =
        `Showing ${filteredUsers.length} of ${users.length} users`;

}

// =====================================
// LIVE WEATHER
// =====================================

// Convert weather codes into descriptions and icons.

function getWeatherInfo(code, isDay) {

    const weatherTypes = {
        0: ["Clear sky", isDay ? "☀️" : "🌙"],
        1: ["Mainly clear", "🌤️"],
        2: ["Partly cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Foggy", "🌫️"],
        48: ["Depositing rime fog", "🌫️"],
        51: ["Light drizzle", "🌦️"],
        53: ["Moderate drizzle", "🌦️"],
        55: ["Dense drizzle", "🌧️"],
        61: ["Slight rain", "🌧️"],
        63: ["Moderate rain", "🌧️"],
        65: ["Heavy rain", "🌧️"],
        71: ["Slight snowfall", "🌨️"],
        73: ["Moderate snowfall", "🌨️"],
        75: ["Heavy snowfall", "❄️"],
        80: ["Rain showers", "🌦️"],
        81: ["Moderate showers", "🌧️"],
        82: ["Heavy showers", "⛈️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm with hail", "⛈️"],
        99: ["Heavy thunderstorm", "⛈️"]
    };

    return weatherTypes[code] || ["Unknown conditions", "🌡️"];
}

// =====================================
// FETCH WEATHER BY CITY
// =====================================

async function fetchWeather(city = "Durban") {

    weatherStatus.textContent =
        "Searching for weather information...";

    try {

        // STEP 1: Find city coordinates

        const geoUrl =
            `${GEO_API}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const geoResponse = await fetch(geoUrl);

        if (!geoResponse.ok) {
            throw new Error("City search failed.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Try another city.");
        }

        const location = geoData.results[0];

        const latitude = location.latitude;
        const longitude = location.longitude;

        // STEP 2: Request live weather

        const weatherUrl =
            `${WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto`;

        const weatherResponse = await fetch(weatherUrl);

        if (!weatherResponse.ok) {
            throw new Error("Weather service unavailable.");
        }

        const weatherData = await weatherResponse.json();

        const current = weatherData.current;

        if (!current) {
            throw new Error("Weather information is unavailable.");
        }

        // STEP 3: Display weather

        const [description, icon] = getWeatherInfo(
            current.weather_code,
            current.is_day
        );

        document.getElementById("weatherLocation").textContent =
            `${location.name}, ${location.country}`;

        document.getElementById("weatherTemp").textContent =
            `${Math.round(current.temperature_2m)}°C`;

        document.getElementById("weatherDescription").textContent =
            description;

        document.getElementById("weatherIcon").textContent =
            icon;

        document.getElementById("humidity").textContent =
            `${current.relative_humidity_2m}%`;

        document.getElementById("windSpeed").textContent =
            `${current.wind_speed_10m} km/h`;

        document.getElementById("feelsLike").textContent =
            `${Math.round(current.apparent_temperature)}°C`;

        document.getElementById("coordinates").textContent =
            `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;

        temperature.textContent =
            `${Math.round(current.temperature_2m)}°`;

        weatherSummary.textContent = description;

        selectedCity = location.name;

        weatherStatus.textContent =
            `Weather successfully updated for ${location.name}.`;

        updateTime();

    } catch (error) {

        weatherStatus.textContent = error.message;

        console.error("Weather API error:", error);

    }

}

// =====================================
// EVENT LISTENERS
// =====================================

// Search users

searchInput.addEventListener("input", displayUsers);

// Filter by city

cityFilter.addEventListener("change", displayUsers);

// Sort users

sortFilter.addEventListener("change", displayUsers);

// Reset filters

document.getElementById("resetFilters")
    .addEventListener("click", () => {

        searchInput.value = "";
        cityFilter.value = "all";
        sortFilter.value = "default";

        displayUsers();

    });

// Reload user data

document.getElementById("reloadUsers")
    .addEventListener("click", fetchUsers);

// Search weather

async function searchWeather() {

    const cityInput = document.getElementById("cityInput");

    const city = cityInput.value.trim();

    if (!city) {

        weatherStatus.textContent =
            "Please enter a city name.";

        return;

    }

    await fetchWeather(city);

}

document.getElementById("weatherSearchBtn")
    .addEventListener("click", searchWeather);

document.getElementById("cityInput")
    .addEventListener("keydown", event => {

        if (event.key === "Enter") {
            searchWeather();
        }

    });

// Refresh everything

document.getElementById("refreshAll")
    .addEventListener("click", async () => {

        const button = document.getElementById("refreshAll");

        button.disabled = true;
        button.textContent = "Refreshing...";

        try {

            await Promise.all([
                fetchUsers(),
                fetchWeather(selectedCity)
            ]);

        } finally {

            button.disabled = false;
            button.textContent = "↻ Refresh All";

        }

    });

// =====================================
// START APPLICATION
// =====================================

fetchUsers();
fetchWeather("Durban");
