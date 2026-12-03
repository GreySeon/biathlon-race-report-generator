// Competition type
const competition = document.getElementById("competition");
// Venue
const venue = document.getElementById("venue");
const venueDataByCompetition = {
  world_cup: "JSON/world_cup_venues.json",
  ibu_cup: "JSON/ibu_cup_venues.json",
};
let populatedVenues = [];
// Gender
const gender = document.getElementById("gender");
let previousGender = "";
// Race type
const race = document.getElementById("race");
let previousRaceValue = "";
// Biathletes
let biathletes = [
  AthleteResultRow.fromExisting(1),
  AthleteResultRow.fromExisting(2),
  AthleteResultRow.fromExisting(3),
  AthleteResultRow.fromExisting(4),
  AthleteResultRow.fromExisting(5),
  AthleteResultRow.fromExisting(6),
];
let populatedBiathletes = [];
const winnerTimeLabel = document.getElementById("winner_time_label");

const addRowsButton = document.getElementById("add_rows");

const description = document.getElementById("description");

const output = document.getElementById("output");

const generateTextButton = document.getElementById("generate_text");
const copyTextButton = document.getElementById("copy_text");

const codes = [222, 333, 444, 555]; // DNS, DNF, LAP, DSQ

function changeDescription() {
  if (!isRelayRaceValue(race.value) && gender.value === "men") {
    description.value = "\n\n🚀 **Швидкість українців:**\n";
  } else if (!isRelayRaceValue(race.value) && gender.value === "women") {
    description.value = "\n\n🚀 **Швидкість українок:**\n";
  } else if (race.value === "classic" && gender.value === "women") {
    description.value = "\n\n🎯 **Стрільба українок:**\n"
  } else {
    description.value = "\n\n🎯 **Стрільба українців:**\n"
  }
}

// Race helpers
function isRelayRaceValue(value) {
  return (
    value === "classic" ||
    value === "mixed" ||
    value === "single"
  );
}

// Compares whether the previous and current race types are both relay or non-relay
function shouldClearOnRaceChange(previousValue, nextValue) {
  return isRelayRaceValue(previousValue) !== isRelayRaceValue(nextValue);
}

function clearAthleteRows() {
  for (const athlete of biathletes) {
    athlete.list.replaceChildren();
    athlete.name.value = "";
  }
}

// Delete dynamically generated rows
function removeAthleteRow(row) {
  row.row.remove();

  const index = biathletes.indexOf(row);
  if (index !== -1) {
    biathletes.splice(index, 1);
  }
}

function validatePlaceInput(input) {
  let value = input.value.replace(/\D/g, "");
  value = value.slice(0, 3);
  input.value = value;
}

// Shooting helpers
function getShootingRules() {
  if (isRelayRaceValue(race.value)) {
    return {
      maxLength: 2,
      maxValue: 24,
    };
  } else {
    return {
      maxLength: 1,
      maxValue: 5,
    };
  }
}

function changeShootingFormat(input) {
  let value = input.value.replace(/\D/g, "");

  const rules = getShootingRules();
  input.maxLength = rules.maxLength;

  value = value.slice(0, rules.maxLength);

  if (Number(value) > rules.maxValue) {
    value = value.slice(0, -1);
  }

  if (!isRelayRaceValue(race.value)) {
    value = value.replace(/[6-9]/g, "").slice(0, 1);
  }

  input.value = value;
}

function disableShooting() {
  for (const biathlete of biathletes) {
    const shouldDisableLastShots =
      isRelayRaceValue(race.value) || race.value === "sprint";
    biathlete.shooting[2].disabled = shouldDisableLastShots;
    biathlete.shooting[3].disabled = shouldDisableLastShots;
  }
}

// Time helpers
function addHours() {
  if (race.value == "classic" || race.value == "mixed") {
    winnerTimeLabel.textContent = "Час: 1:";
  } else {
    winnerTimeLabel.textContent = "Час:";
  }
}

function getTimeParts(biathlete) {
  const [minutes, seconds, tenths] = biathlete.time.map(
    (input) => input.value || "0",
  );
  return {
    minutes: Number(minutes),
    seconds: Number(seconds),
    tenths: Number(tenths),
  };
}

function isWinnerHourRace() {
  return race.value === "classic" || race.value === "mixed";
}

function formatTime(biathlete) {
  const { minutes, seconds, tenths } = getTimeParts(biathlete);

  if (minutes === 0 && seconds === 0 && tenths === 0) {
    return "+0.0";
  }

  if (minutes === 0) {
    return `+${seconds}.${tenths}`;
  }

  if (isWinnerHourRace() && biathlete == biathletes[0]) {
    return `1:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
  }

  if (biathlete == biathletes[0]) {
    return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
  }

  return `+${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
}


function bindAthleteInputHandlers() {
  for (const biathlete of biathletes) {
    if (biathlete.athleteNumber >= 7) {
      biathlete.placeNumber.addEventListener("input", () => validatePlaceInput(biathlete.placeNumber));
    }

    for (const input of biathlete.shooting) {
      input.addEventListener("input", () => changeShootingFormat(input));
    }

    for (const input of biathlete.time) {
      input.addEventListener("input", (event) => {
        const value = event.currentTarget.value.replace(/\D/g, "").slice(0, 2);
        event.currentTarget.value =
          Number(value) > 59 ? value.slice(0, 1) : value;
      });
    }
  }
}

async function loadJson(url) {
  const response = await fetch(url);
  return response.json();
}

async function populateVenues() {
  venue.replaceChildren(); // Clear previous options

  const sourceData = venueDataByCompetition[competition.value];
  if (!sourceData) {
    populatedVenues = [];
    return;
  }

  const venues = await loadJson(sourceData);
  populatedVenues = venues;

  const options = venues.map(({ number, flag, stadium }) => {
    return new Option(`${number}. ${flag} ${stadium}`, String(number));
  });

  venue.append(...options); // "..." is used instead of a "for" loop

  if (venues.length >= 2) {
    venue.selectedIndex = 1; // Select the 2nd option
  }
}

async function loadBiathleteData() {
  const [men, women, countries] = await Promise.all([
    loadJson("JSON/men_biathletes.json"),
    loadJson("JSON/women_biathletes.json"),
    loadJson("JSON/countries.json"),
  ]);

  return { men, women, countries };
}

async function populateBiathletes(generated) {
  const athleteData = await loadBiathleteData();
  let sourceData;

  if (isRelayRaceValue(race.value)) {
    sourceData = athleteData.countries;
  } else if (gender.value === "men") {
    sourceData = athleteData.men;
  } else if (gender.value === "women") {
    sourceData = athleteData.women;
  } else {
    return;
  }

  populatedBiathletes = sourceData;

  for (const biathlete of biathletes) {
    biathlete.list.replaceChildren(); // Clear previous options

    let rowSourceData = sourceData;

    if (!generated) {
      biathlete.name.value = "";
    }

    if (biathlete.mode === "dynamic") {
      rowSourceData = sourceData.filter((athlete) =>
        athlete.country === "Україна"
      );

      if (isRelayRaceValue(race.value)) {
        biathlete.name.value = "Україна";
      }
    }

    const options = rowSourceData.map((item) => {
      const value = isRelayRaceValue(race.value) ? item.country : item.name;
      const label = item.flag;

      const option = document.createElement("option");
      option.value = value;
      option.label = label;
      return option;
    });

    biathlete.list.append(...options);
  }
}

// Gives the code one clean source of truth for the current state
function getReportState() {
  return {
    competition: competition.value,
    venue: venue.value,
    gender: gender.value,
    race: race.value,
    athletes: biathletes.map((athlete) => ({
      name: athlete.name.value,
      shooting: athlete.shooting.map((input) => input.value),
      time: athlete.time.map((input) => input.value),
    })),
  };
}

function getSelectedTop() {
  const selectedTop = [];

  for (const biathlete of biathletes) {
    if (isRelayRaceValue(race.value)) {
      selectedTop.push(populatedBiathletes.find(
        (team) => team.country === biathlete.name.value,
      ));
    } else {
      selectedTop.push(populatedBiathletes.find(
        (athlete) => athlete.name === biathlete.name.value,
      ));
    }
  }

  return selectedTop;
}

function getShootings() {
  const shootings = [];

  for (const biathlete of biathletes) {
    if (codes.includes(Number(getPlaceNumber(biathlete)))) {
      shootings.push("");
    } else if (race.value == "sprint" || isRelayRaceValue(race.value)) {
      shootings.push("(" + biathlete.shooting[0].value + 
        "+" + biathlete.shooting[1].value + ")");
    } else {
      shootings.push("(" + biathlete.shooting[0].value + 
        "+" + biathlete.shooting[1].value +
        "+" + biathlete.shooting[2].value +
        "+" + biathlete.shooting[3].value + ")");
    }
  }

  return shootings;
}

function getTimes() {
  const times = [];

  for (const biathlete of biathletes) {
    if (codes.includes(Number(getPlaceNumber(biathlete)))) {
      times.push("");
    } else {
      times.push(formatTime(biathlete));
    }
  }

  return times;
}

// Helper function to obtain finishing place of a biathlete
function getPlaceNumber(biathlete) {
  if (typeof biathlete.placeNumber === "number") {
    return biathlete.placeNumber;
  }

  return biathlete.placeNumber.value;
}

// Error handling
function validateReportState(state) {
  if (!competition.value) {
    alert("Змагання не було вибрано!"); 
    return 1;
  } else if (!gender.value && race.value != "mixed" && race.value != "single") {
    alert("Гендер не було вибрано!"); 
    return 1;
  } else if (!race.value) {
    alert("Гонку не було вибрано!"); 
    return 1;
  }

  const seenNames = new Map();
  const seenPlaces = new Map();

  for (const biathlete of biathletes) {
    const place = Number(getPlaceNumber(biathlete));
    const name = biathlete.name.value;

    if (!place) {
      alert(
        isRelayRaceValue(race.value)
          ? "Місця для країни не було вибрано!"
          : "Місця для біатлоніста не було вибрано!",
      );
      return 1;
    }

    if (seenPlaces.has(place) && place < 200) {
      const duplicateName = seenPlaces.get(place);

      alert(
        isRelayRaceValue(race.value)
          ? `${place} місце використано двічі: для ${duplicateName} та ${name}!`
          : `${place} місце використано двічі: для ${duplicateName} та ${name}!`,
      );
      return 1;
    }

    if (!name) {
      alert(
        isRelayRaceValue(race.value)
          ? `Країни для ${place} місця не було вибрано!`
          : `Біатлоніста для ${place} місця не було вибрано!`,
      );
      return 1;
    }

    if (seenNames.has(name)) {
      const firstPlace = seenNames.get(name);
      
      alert(
        isRelayRaceValue(race.value)
          ? `${firstPlace} місце та ${place} місце мають одну країну!`
          : `${firstPlace} місце та ${place} місце мають одного біатлоніста!`,
      );
      return 1;
    }

    seenNames.set(name, place);
    seenPlaces.set(place, name);
  }

  if (getTimeParts(biathletes[0]).minutes === 0) {
    alert("Некоректний переможний час для 1 місця!");
    return 1;
  }

  return 0;
}

function getGenderLabel() {
  const masculineRaces = ["sprint", "masstart", "masstart60"];

  if (gender.value === "" || race.value === "mixed" || race.value === "single") {
    return " ";
  }

  if (gender.value === "men") {
    return masculineRaces.includes(race.value) ? " чоловічого " : " чоловічої ";
  }

  if (gender.value === "women") {
    return masculineRaces.includes(race.value) ? " жіночого " : " жіночої ";
  }

  return "";
}

function getRaceLabel() {
  const labels = {
    sprint: "спринту",
    pursuit: "гонки переслідування",
    individual: "індивідуальної гонки",
    short: "короткої індивідуальної гонки",
    masstart: "масстарту",
    masstart60: "масстарту-60",
    classic: "класичної естафети",
    mixed: "змішаної естафети",
    single: "одиночної змішаної естафети",
  };

  return labels[race.value];
}

function getResultName(biathlete) {
  return isRelayRaceValue(race.value)
    ? biathlete.country
    : biathlete.name;
}

function hasFinished(row) {
  const place = Number(getPlaceNumber(row));

  if (place === 222) return "DNS";
  if (place === 333) return "DNF";
  if (place === 444) return "LAP";
  if (place === 555) return "DSQ";
  return "finished";
}

function buildResultRow(position, biathlete, shooting, time) {
  return `${position}. ${biathlete.flag} ${getResultName(biathlete)} ${shooting} ${time}`;
}

function generateText() {
  const state = getReportState();
  let error = validateReportState(state);

  if (error === 1) {
    output.value = "";
    return;
  }

  const selectedCompetition = competition.options[competition.selectedIndex].text;
  const selectedVenue = populatedVenues.find(
    (item) => String(item.number) === venue.value,
  );

  const modifiedGender = getGenderLabel();
  const modifiedRace = getRaceLabel();
  const selectedTop = getSelectedTop();
  const shootings = getShootings();
  const times = getTimes();

  const descriptionText = description.value === ""
                          ? "\n\n"
                          : "\n\n" + description.value + "\n\n";
  /*let speedOrShooting = "";

  if (biathletes.length > 6) {
    if (!isRelayRaceValue(race.value) && gender.value === "men") {
      speedOrShooting = "🚀 **Швидкість українців:**";
    } else if (!isRelayRaceValue(race.value) && gender.value === "women") {
      speedOrShooting = "🚀 **Швидкість українок:**";
    } else if (race.value === "classic" && gender.value === "women") {
      speedOrShooting = "🎯 **Стрільба українок:**"
    } else {
      speedOrShooting = "🎯 **Стрільба українців:**"
    }
  }*/

  const topRows = [];
  const dynamicRows = [];

  biathletes.forEach((row, index) => {
    const biathlete = selectedTop[index];
    if (!biathlete) return;

    const status = hasFinished(row);
    const position =
      status === "finished"
        ? getPlaceNumber(row) || index + 1
        : status;

    const result = buildResultRow(
      position,
      biathlete,
      shootings[index],
      times[index],
    );

    if (row.mode === "dynamic") {
      dynamicRows.push({
        place: Number(getPlaceNumber(row)),
        status,
        originalIndex: index,
        result,
      });
    } else {
      topRows.push(result);
    }
  });

  dynamicRows.sort((a, b) => {
    const aFinished = a.status === "finished";
    const bFinished = b.status === "finished";

    if (aFinished && !bFinished) return -1;
    if (!aFinished && bFinished) return 1;

    if (aFinished && bFinished) {
      return a.place - b.place;
    }

    return a.originalIndex - b.originalIndex;
  });

  const sortedDynamicRows = dynamicRows.map((item) => item.result);

  const rows = sortedDynamicRows.length
    ? `${topRows.join("\n")}\n...\n${sortedDynamicRows.join("\n")}`
    : topRows.join("\n");

  output.value =
    "🏆" + selectedVenue.flag + " **" +
    selectedCompetition + ", " +
    selectedVenue.number + "-й етап** " +
    selectedVenue.flag + "🏆\n**" +
    selectedVenue.stadium + ", " +
    selectedVenue.country + "** " +
    "\n**Результати" +
    modifiedGender +
    modifiedRace + "**\n\n" +
    rows +
    descriptionText /*+
    speedOrShooting*/;
}

function copyText() {
  if (!output) return;

  if (output.value === "") {
    alert("Неможливо скопіювати пустий текст!");
    return;
  }

  const text = output.value;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    navigator.clipboard.writeText(text).then(() => {
      alert("Скопійовано!");
    }).catch(() => {
      if (copyTextWithSelection(output)) {
        alert("Скопійовано!");
      }
    });
    return;
  }

  if (copyTextWithSelection(output)) {
    alert("Скопійовано!");
  }
}

function copyTextWithSelection(output) {
  output.focus();
  output.select();
  output.setSelectionRange(0, output.value.length);
  return document.execCommand("copy");
}

// Обмежити генерацію додаткових рядків до одного для естафет
function pruneDynamicRowsForRelay() {
  const dynamicRows = biathletes.filter(
    (biathlete) => biathlete.mode === "dynamic"
  );

  for (const row of dynamicRows.slice(1)) {
    removeAthleteRow(row);
  }
}

competition.addEventListener("change", populateVenues);
gender.addEventListener("change", () => {
  // Reset immediately if no gender was selected
  const shouldResetSelection =
    previousGender === "" ? true :
    !isRelayRaceValue(race.value) && previousGender !== gender.value;
    // resets only when the race isn't a relay but gender changed

  if (shouldResetSelection) {
    clearAthleteRows();
    populateBiathletes();
  }

  changeDescription();

  previousGender = gender.value;
});
race.addEventListener("change", () => {
  const shouldClear = shouldClearOnRaceChange(previousRaceValue, race.value);

  if (isRelayRaceValue(race.value)) {
    pruneDynamicRowsForRelay();
  }

  if (shouldClear) {
    clearAthleteRows();
    populateBiathletes();
  }

  disableShooting();
  addHours();
  changeDescription();

  for (const athlete of biathletes) {
    for (const input of athlete.shooting) {
      changeShootingFormat(input);
    }
  }

  previousRaceValue = race.value;
});
bindAthleteInputHandlers();

addRowsButton.addEventListener("click", () => {
  if (
    isRelayRaceValue(race.value) &&
    biathletes.some((biathlete) => biathlete.mode === "dynamic")
  ) {
    alert("Не можна згенерувати більше 1 рядка для естафет!");
    return;
  }

  const nextPlace = biathletes.length + 1;
  biathletes.push(AthleteResultRow.createDynamic(nextPlace));
  bindAthleteInputHandlers();
  populateBiathletes(true);
  disableShooting();
});

generateTextButton.addEventListener("click", generateText);
copyTextButton.addEventListener("click", copyText);
