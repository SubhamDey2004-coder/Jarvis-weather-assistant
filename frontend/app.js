const apiKey = "fc4d4818979fbc3aa6433c09ad227beb";

// UI Elements
const statusText = document.getElementById("status");
const tempText = document.getElementById("temp");
const descText = document.getElementById("desc");
const locationText = document.getElementById("location");
const loader = document.getElementById("loader");

// 🎤 Speech Recognition
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
    alert("Speech Recognition not supported in this browser");
} else {
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
        statusText.innerText = "Listening...";
    };

    recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log("You said:", transcript);

        if (transcript.includes("jarvis")) {
            handleCommand(transcript);
        }
    };

    recognition.onerror = (event) => {
        statusText.innerText = "Error: " + event.error;
    };

    recognition.start();
}

// 🔊 AUDIO CONTROL
let audioEnabled = false;
let voices = [];

// Load voices properly (Chrome issue fix)
window.speechSynthesis.onvoiceschanged = () => {
    voices = window.speechSynthesis.getVoices();
};

function enableAudio() {
    audioEnabled = true;

    // 🔥 Important: unlock audio context
    const dummy = new SpeechSynthesisUtterance(" ");
    window.speechSynthesis.speak(dummy);

    speak("Voice enabled");
}

// 🧠 Command Handler
function handleCommand(transcript) {
    if (transcript.includes("weather")) {
        speak("Getting current weather");
        getLocationAndWeather("weather");
    }

    else if (transcript.includes("forecast")) {
        speak("Getting weather forecast");
        getForecast();
    }

    else if (transcript.includes("humidity")) {
        speak("Getting humidity details");
        getLocationAndWeather("humidity");
    }

    else {
        speak("Sorry, I didn't understand");
    }
}

// 📍 Get Location
function getLocationAndWeather(mode = "weather") {
    if (navigator.geolocation) {
        showLoader();
        navigator.geolocation.getCurrentPosition(
            position => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                fetchWeather(lat, lon, mode);
            },
            error => {
                hideLoader();
                statusText.innerText = "Location permission denied";
                speak("Location access denied");
            }
        );
    } else {
        statusText.innerText = "Geolocation not supported";
    }
}

// 🌦️ Current Weather
function fetchWeather(lat, lon, mode = "weather") {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            hideLoader();

            if (data.cod !== 200) throw new Error("API error");

            const temp = data.main.temp;
            const desc = data.weather[0].description;
            const humidity = data.main.humidity;
            const city = data.name;

            locationText.innerText = city;

            if (mode === "humidity") {
                tempText.innerText = "";
                descText.innerText = `Humidity: ${humidity}%`;
                statusText.innerText = "Humidity updated";

                speak(`Humidity in ${city} is ${humidity} percent`);
            } else {
                tempText.innerText = `${temp}°C`;
                descText.innerText = desc;
                statusText.innerText = "Weather updated";

                speak(`Current temperature in ${city} is ${temp} degrees with ${desc}`);
            }
        })
        .catch(() => {
            hideLoader();
            statusText.innerText = "Failed to fetch weather";
            speak("Unable to get weather data");
        });
}

// 📊 Forecast
function getForecast() {
    if (navigator.geolocation) {
        showLoader();
        navigator.geolocation.getCurrentPosition(position => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

            fetch(url)
                .then(res => res.json())
                .then(data => {
                    hideLoader();

                    const next = data.list[0];
                    const temp = next.main.temp;
                    const desc = next.weather[0].description;

                    tempText.innerText = `${temp}°C`;
                    descText.innerText = "Forecast: " + desc;
                    statusText.innerText = "Forecast updated";

                    speak(`Upcoming weather is ${desc} with temperature around ${temp} degrees`);
                })
                .catch(() => {
                    hideLoader();
                    statusText.innerText = "Failed to fetch forecast";
                    speak("Unable to get forecast data");
                });
        });
    }
}

// 🔄 Loader
function showLoader() {
    if (loader) loader.classList.remove("hidden");
}

function hideLoader() {
    if (loader) loader.classList.add("hidden");
}

// 🔊 SPEAK (FIXED)
function speak(text) {
    if (!audioEnabled) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-US";
    speech.volume = 1;
    speech.rate = 1;
    speech.pitch = 1;

    // Pick a stable voice (optional but improves reliability)
    if (voices.length > 0) {
        speech.voice = voices[0];
    }

    console.log("Speaking:", text);
    window.speechSynthesis.speak(speech);
}