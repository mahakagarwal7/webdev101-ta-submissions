var words = ["river", "bright", "window", "quiet", "forest", "learn", "beyond",
    "silver", "garden", "motion", "cloud", "simple", "craft", "light",
    "open", "gentle", "bridge", "clear", "future", "steady"];
var inputField = document.querySelector("#input-field");
var display = document.querySelector("#text");
var timeDisplay = document.querySelector("#time");
var allLetters;
var target = "";
var timer = null;
var started = null;
var finished = false;
var previousInput = "";
var duration = 30;

function renderText() {
    var oldText = target;
    target = "";
    for (var i = 0; i < 12; i++) {
        var index = Math.floor(Math.random() * words.length);
        if (i > 0) target = target + " ";
        target = target + words[index];
    }
    if (target === oldText) {
        target = target + " " + words[0];
    }
    display.textContent = "";
    for (var j = 0; j < target.length; j++) {
        var span = document.createElement("span");
        span.className = "letter";
        span.textContent = target[j];
        display.appendChild(span);
    }
    allLetters = display.querySelectorAll(".letter");
}

function updateLetterDetails(input) {
    for (var i = 0; i < allLetters.length; i++) {
        allLetters[i].className = "letter";
        if (i < input.length) {
            if (input[i] === target[i]) {
                allLetters[i].classList.add("correct");
            } else {
                allLetters[i].classList.add("incorrect");
            }
        } else if (i === input.length) {
            allLetters[i].classList.add("current");
        }
    }
}

function endTest() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    var elapsed = (performance.now() - started) / 1000;
    if (elapsed < 0.001) elapsed = 0.001;
    var value = inputField.value;
    var correct = 0;
    for (var i = 0; i < value.length; i++) {
        if (value[i] === target[i]) correct++;
    }
    var wpm = Math.round(correct / 5 * 60 / elapsed);
    var accuracy = 0;
    if (value.length > 0) {
        accuracy = Math.round(correct / value.length * 100);
    }
    document.querySelector("#wpm").textContent = wpm;
    document.querySelector("#accuracy").textContent = accuracy + "%";
    document.querySelector("#results").hidden = false;
    inputField.disabled = true;
}

function reset() {
    clearInterval(timer);
    timer = null;
    started = null;
    finished = false;
    previousInput = "";
    inputField.value = "";
    inputField.disabled = false;
    timeDisplay.textContent = duration;
    document.querySelector("#results").hidden = true;
    renderText();
    updateLetterDetails("");
}

function updateTimer() {
    var remaining = duration - (performance.now() - started) / 1000;
    if (remaining < 0) remaining = 0;
    timeDisplay.textContent = Math.ceil(remaining);
    if (remaining <= 0) endTest();
}

document.addEventListener("DOMContentLoaded", reset);
inputField.addEventListener("input", function () {
    if (finished) return;
    if (started !== null && performance.now() - started >= duration * 1000) {
        inputField.value = previousInput;
        updateLetterDetails(previousInput);
        timeDisplay.textContent = 0;
        endTest();
        return;
    }
    if (started === null && inputField.value.length > 0) {
        started = performance.now();
        timer = setInterval(updateTimer, 100);
    }
    if (inputField.value.length > target.length) {
        inputField.value = inputField.value.slice(0, target.length);
    }
    previousInput = inputField.value;
    updateLetterDetails(inputField.value);
    if (started !== null && inputField.value.length === target.length) {
        endTest();
    }
});
inputField.addEventListener("paste", function (event) {
    event.preventDefault();
});
inputField.addEventListener("drop", function (event) {
    event.preventDefault();
});
inputField.addEventListener("focus", function () {
    display.classList.add("focused");
});
inputField.addEventListener("blur", function () {
    display.classList.remove("focused");
});
document.querySelector("#reset").addEventListener("click", function () {
    reset();
    inputField.focus();
});
