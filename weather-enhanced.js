// Enhanced weather box functionality with improved location detection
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

    if (!cityNameEl || !tempValue) {
        console.log('Weather box elements not found');
        return;
    }

    getUserLocation();

    async function getUserLocation() {
        showLoading();
        
        const isLocalhost = window.location.hostname === 'localhost' || 
                           window.location.hostname === '127.0.0.1' ||
                           window.location.hostname === '';
        
        if (!isLocalhost && window.location.protocol !== 'https:') {
            console.warn('Geolocation requires HTTPS. Using IP-based location.');
            await getLocationFromIP();
            return;
        }

        if (!navigator.geolocation) {
            console.warn('Geolocation not supported. Using IP-based location.');
            await getLocationFromIP();
            return;
        }

        const cachedLocation = localStorage.getItem('cachedLocation');
        if (cachedLocation) {
            try {
                const location = JSON.parse(cachedLocation);
                const now = new Date().getTime();
                if (now - location.timestamp < 3600000) {
                    console.log('Using cached location');
                    await getWeatherByCoordinates(location.lat, location.lon);
                    return;
                }
            } catch (e) {
                console.log('Invalid cached location, fetching fresh');
            }
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                localStorage.setItem('cachedLocation', JSON.stringify({
                    lat: lat,
                    lon: lon,
                    timestamp: new Date().getTime()
                }));
                await getWeatherByCoordinates(lat, lon);
            },
            async (error) => {
                console.error('Geolocation error:', error);
                let errorMessage = 'Unable to access your location.';
                
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage = 'Location access denied by user.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage = 'Location information unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMessage = 'Location request timed out.';
                        break;
                }
                
                await getLocationFromIP();
                showError(errorMessage + ' Using approximate location.');
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 300000
            }
        );
    }

    async function getLocationFromIP() {
        try {
            const response = await fetch('https://ipapi.co/json/');
            if (!response.ok) throw new Error('IP location failed');
            
            const data = await response.json();
            const lat = data.latitude;
            const lon = data.longitude;
            
            if (lat && lon) {
                await getWeatherByCoordinates(lat, lon);
            } else {
                throw new Error('Invalid IP location data');
            }
        } catch (error) {
            console.error('IP location error:', error);
            await getWeatherByCoordinates(18.5204, 73.8567);
            showError('Using default location (Pune, India).');
        }
    }

    async function getWeatherByCoordinates(lat, lon) {
        try {
            const geoResponse = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`
            );
            
            if (!geoResponse.ok) {
                throw new Error('Failed to get location data');
            }
            
            const geoData = await geoResponse.json();
            
            let city = 'Your Location';
            let country = '';
            
            if (geoData && geoData.address) {
                city = geoData.address.city || geoData.address.town || geoData.address.village || 'Your Location';
                country = geoData.address.country || '';
            }
            
            displayLocation(city, country);
            
            const weatherResponse = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relativehumidity_2m,windspeed_10m,precipitation&timezone=auto`
            );
            
            if (!weatherResponse.ok) {
                throw new Error('Failed to get weather data');
            }
            
            const weatherData = await weatherResponse.json();
            displayWeather(weatherData, city);
            
        } catch (error) {
            console.error('Error fetching weather data:', error);
            displayLocation('Location', 'Weather data unavailable');
            displayWeather({ 
                current_weather: { 
                    temperature: '--', 
                    windspeed: '--',
                    weathercode: 0
                }
            }, 'Location');
        }
    }

    function displayLocation(city, country) {
        if (cityNameEl) cityNameEl.textContent = city;
        if (countryNameEl) countryNameEl.textContent = country;
    }

    function displayWeather(data, cityName) {
        const current = data.current_weather;
        
        if (tempValue) tempValue.textContent = Math.round(current.temperature) || '--';
        if (weatherDesc) weatherDesc.textContent = getWeatherDescription(current.weathercode) || 'Loading...';
        if (windInfo) windInfo.textContent = `Wind: ${Math.round(current.windspeed) || '--'} km/h`;
        if (rainInfo) rainInfo.textContent = `Rain: ${data.hourly?.precipitation?.[0] || 0} mm`;
        if (weatherIcon) weatherIcon.textContent = getWeatherIcon(current.weathercode) || '☀️';
        
        hideLoading();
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
        return descriptions[code] || 'Weather data unavailable';
    }

    function showLoading() {
        if (loadingLocation) loadingLocation.style.display = 'block';
        if (locationError) locationError.style.display = 'none';
    }

    function hideLoading() {
        if (loadingLocation) loadingLocation.style.display = 'none';
    }

    function showError(message) {
        if (locationError) {
            locationError.style.display = 'block';
            locationError.querySelector('p').textContent = message;
        }
        if (loadingLocation) loadingLocation.style.display = 'none';
    }

    function retryLocation() {
        if (locationError) locationError.style.display = 'none';
        getUserLocation();
    }
}

// Manual location input functionality
function showManualLocationInput() {
    const city = prompt('Enter your city name:');
    if (city && city.trim()) {
        getWeatherByCity(city.trim());
    }
}

async function getWeatherByCity(city) {
    try {
        const loadingLocation = document.getElementById('loading-location');
        if (loadingLocation) loadingLocation.style.display = 'block';
        
        const geoResponse = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}&limit=1`
        );
        
        if (!geoResponse.ok) throw new Error('Failed to geocode city');
        
        const geoData = await geoResponse.json();
        
        if (geoData && geoData.length > 0) {
            const lat = parseFloat(geoData[0].lat);
            const lon = parseFloat(geoData[0].lon);
            
            localStorage.setItem('cachedLocation', JSON.stringify({
                lat: lat,
                lon: lon,
                timestamp: new Date().getTime()
            }));
            
            initWeatherBox();
        } else {
            throw new Error('City not found');
        }
    } catch (error) {
        console.error('Error getting weather by city:', error);
        alert('Could not find weather for this city. Please try again.');
        const loadingLocation = document.getElementById('loading-location');
        if (loadingLocation) loadingLocation.style.display = 'none';
    }
}

// Initialize weather box
document.addEventListener("DOMContentLoaded", function() {
    if (document.getElementById('special-weather-box')) {
        initWeatherBox();
    }
});
