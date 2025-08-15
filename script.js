// Weather box functionality with location detection
function initWeatherBox() {
    const cityNameEl = document.getElementById('city-name');
    const countryNameEl = document.getElementById('country-name');
    const weatherIcon = document.getElementById('weather-icon');
    const tempValue = document.getElementById('temp-value');
    const weatherDesc = document.getElementById('weather-desc');
    const windInfo = document.getElementById('wind-info');
    const rainInfo = document.getElementById('rain-info');
    const loadingLocation = document.getElementById('loading-location');
    const locationError = document.getElementById('location-error');

    // Get user's location and weather
    getUserLocation();

    function getUserLocation() {
        console.log("Attempting to get user location...");
        showLoading();
        
        if (!navigator.geolocation) {
            console.error('Geolocation is not supported by this browser.');
            showError('Geolocation is not supported by this browser.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                console.log("Location retrieved successfully:", position);
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                getWeatherByCoordinates(lat, lon);
            },
            (error) => {
                console.error('Error getting location:', error);
                // Fallback to default location (Pune)
                getWeatherByCoordinates(18.5204, 73.8567);
                showError('Using default location. Enable location services for accurate weather.');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000
            }
        );
    }

    async function getWeatherByCoordinates(lat, lon) {
        try {
            showLoading();
            console.log(`Fetching weather for coordinates: ${lat}, ${lon}`);
            
            // Get city name from coordinates using reverse geocoding
            const geoResponse = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`
            );
            
            if (!geoResponse.ok) {
                console.error('Failed to get location data:', geoResponse.statusText);
                throw new Error('Failed to get location data');
            }
            
            const geoData = await geoResponse.json();
            
            if (geoData && geoData.address) {
                const city = geoData.address.city || geoData.address.town || geoData.address.village || 'Your Location';
                const country = geoData.address.country || 'Unknown';
                displayLocation(city, country);
                
                // Get weather data from Open-Meteo
                const weatherResponse = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,windspeed_10m,precipitation`
                );
                
                if (!weatherResponse.ok) {
                    console.error('Failed to get weather data:', weatherResponse.statusText);
                    throw new Error('Failed to get weather data');
                }
                
                const weatherData = await weatherResponse.json();
                displayWeather(weatherData, city);
            } else {
                console.error('Location not found');
                throw new Error('Location not found');
            }
        } catch (error) {
            console.error('Error fetching data:', error);
            // Fallback to Open-Meteo with default location
            getWeatherFromOpenMeteo(lat, lon);
        }
    }

    async function getWeatherFromOpenMeteo(lat, lon) {
        try {
            const response = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,windspeed_10m,precipitation`
            );
            
            if (!response.ok) {
                console.error('Failed to get weather data:', response.statusText);
                throw new Error('Failed to get weather data');
            }
            
            const data = await response.json();
            
            // Get city name using reverse geocoding
            const geoResponse = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`
            );
            const geoData = await geoResponse.json();
            
            const city = geoData.address?.city || geoData.address?.town || geoData.address?.village || 'Your Location';
            displayLocation(city, geoData.address?.country || '');
            displayWeather(data, city);
            
        } catch (error) {
            console.error('Error:', error);
            // Final fallback
            displayLocation('Your Location', 'Weather data unavailable');
            displayWeather({ current_weather: { temperature: '--', windspeed: '--' } }, 'Your Location');
        }
    }

    function displayLocation(city, country) {
        if (cityNameEl) cityNameEl.textContent = city;
        if (countryNameEl) countryNameEl.textContent = country;
    }

    function displayWeather(data, cityName) {
        const current = data.current_weather;
        
        if (tempValue) tempValue.textContent = Math.round(current.temperature);
        if (weatherDesc) weatherDesc.textContent = getWeatherDescription(current.weathercode);
        if (windInfo) windInfo.textContent = `Wind: ${Math.round(current.windspeed)} km/h`;
        if (rainInfo) rainInfo.textContent = `Rain: ${data.hourly?.precipitation?.[0] || 0} mm`;
        if (weatherIcon) weatherIcon.textContent = getWeatherIcon(current.weathercode);
    }

    function getWeatherIcon(code) {
        const icons = {
            0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️',
            51: '🌧️', 53: '🌧️', 55: '🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️',
            71: '❄️', 73: '❄️', 75: '❄️', 95: '⛈️', 96: '⛈️', 99: '⛈️'
        };
        return icons[code] || '🌤️';
    }

    function getWeatherDescription(code) {
        const descriptions = {
            0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
            45: 'Fog', 48: 'Depositing fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
            55: 'Dense drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
            71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow', 95: 'Thunderstorm',
            96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail'
        };
        return descriptions[code] || 'Unknown';
    }

    function showLoading() {
        if (loadingLocation) loadingLocation.style.display = 'block';
        if (locationError) locationError.style.display = 'none';
    }

    function showError(message) {
        if (locationError) locationError.style.display = 'block';
        if (loadingLocation) loadingLocation.style.display = 'none';
    }

    function retryLocation() {
        if (locationError) locationError.style.display = 'none';
        getUserLocation();
    }
}

// Update date and time
function updateDateTime() {
    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const now = new Date();
        const options = { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        };
        dateElement.innerText = now.toLocaleString(undefined, options);
    }
}

// Initialize date/time and weather box
document.addEventListener("DOMContentLoaded", function() {
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    // Initialize weather box if present
    if (document.getElementById('special-weather-box')) {
        initWeatherBox();
    }
});

// Hamburger menu toggle
function toggleMenu() {
    const nav = document.getElementById('nav');
    const hamburger = document.querySelector('.hamburger');
    
    if (nav && hamburger) {
        nav.classList.toggle('active');
        hamburger.classList.toggle('active');
        document.body.classList.toggle('mobile-menu-open');
    }
}
