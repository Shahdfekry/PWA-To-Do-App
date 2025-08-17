const day = document.getElementById("day");
const month = document.getElementById("month");
const year = document.getElementById("year");
const title = document.getElementById("title");
const mins = document.getElementById("mins");
const hours = document.getElementById("hours");
const currentYear = new Date().getFullYear();

let months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

day.innerHTML += [...Array(31).keys()]
  .map(
    (d) => `
              <option value="${d + 1}">${d + 1}</option>
              `
  )
  .join("");

month.innerHTML += months.map(
  (m, index) => `
            <option value="${index + 1}">${m}</option>
`
);

for (let i = 0; i <= 10; i++) {
  year.innerHTML += `<option value="${currentYear + i}">${
    currentYear + i
  }</option>`;
}
////////////////////////////////////CRUD//////////////////////////////////////////////////////////////
//Database Creation
function setupDB() {
  return idb.open("ToDoDB", 1, (db) => {
    if (!db.objectStoreNames.contains("Tasks")) {
      db.createObjectStore("Tasks", { keyPath: "id", autoIncrement: true });
    }
  });
}

const dbPromise = setupDB();
let currentEditId = null;
function resetForm() {
  title.value = "";
  hours.value = "";
  mins.value = "";
  day.value = "";
  month.value = "";
  year.value = "";
  currentEditId = null;
  document.getElementById("addTask").value = "Add Task";
}

//Add & Update new task
document.getElementById("addTask").addEventListener("click", (event) => {
  const taskData = {
    taskTilte: title.value,
    hours: hours.value,
    mins: mins.value,
    day: day.value,
    month: month.value,
    year: year.value,
    notified: false,
  };

  if (currentEditId !== null) {
    // Update mode
    taskData.id = currentEditId;
    dbPromise
      .then((db) => {
        const tx = db.transaction("Tasks", "readwrite");
        const store = tx.objectStore("Tasks");
        store.put(taskData);
        return tx.done;
      })
      .then(() => {
        resetForm();
        getAllTasks();
      });
  } else {
    // Add mode
    dbPromise
      .then((db) => {
        const tx = db.transaction("Tasks", "readwrite");
        const store = tx.objectStore("Tasks");
        store.add(taskData);
        return tx.done;
      })
      .then(() => {
        resetForm();
        getAllTasks();
      });
  }
});

const addTaskBtn = document.getElementById("addTask");

function validateFormFields() {
  const isValid =
    title.value.trim() &&
    hours.value.trim() &&
    mins.value.trim() &&
    day.value &&
    month.value &&
    year.value;

  addTaskBtn.disabled = !isValid;
  addTaskBtn.style.opacity = isValid ? "1" : "0.6";
  addTaskBtn.style.cursor = isValid ? "pointer" : "not-allowed";
}

[title, hours, mins, day, month, year].forEach((el) =>
  el.addEventListener("input", validateFormFields)
);

window.addEventListener("DOMContentLoaded", validateFormFields);

//get tasks and display them to the screen
function getAllTasks() {
  dbPromise
    .then((db) => {
      const tx = db.transaction("Tasks", "readonly");
      const store = tx.objectStore("Tasks");
      return store.getAll();
    })
    .then((tasks) => {
      displayTasks(tasks);
    });
}

function displayTasks(tasks) {
  const addedTasks = document.getElementById("tasks");
  addedTasks.innerHTML = "";
  tasks.forEach((task) => {
    addedTasks.innerHTML += `
  <div class="task">
    <div class="task-content">
      <p class="${task.notified ? "notified text-gray" : ""}">
      ${task.taskTilte}
      </p>
      <div class="${task.notified ? "text-gray" : ""} date-time " >
        <p>${task.hours}:${task.mins}<p/>
        <p>${task.day}/${task.month}/${task.year}<p/>
      </div>
    </div>
    <div class="circle-btns">
      <button class="circle-btn edit-btn ${
        task.notified ? "disappear" : ""
      }" data-id="${
      task.id
    }"><svg xmlns="http://www.w3.org/2000/svg" height="27px" viewBox="0 -960 960 960" width="27px" fill="#060618"><path d="M167-120q-21 5-36.5-10.5T120-167l40-191 198 198-191 40Zm191-40L160-358l458-458q23-23 57-23t57 23l84 84q23 23 23 57t-23 57L358-160Zm317-600L261-346l85 85 414-414-85-85Z"/></svg></button>
      <button class="circle-btn delete-btn" data-id="${task.id}">X</button>
    </div>
  </div>
  `;
  });
}

window.addEventListener("DOMContentLoaded", () => {
  getAllTasks();
});

//delte task
document.getElementById("tasks").addEventListener("click", (event) => {
  if (event.target.classList.contains("delete-btn")) {
    const taskId = Number(event.target.dataset.id);
    deleteTask(taskId);
  }
});
function deleteTask(id) {
  dbPromise
    .then((db) => {
      const tx = db.transaction("Tasks", "readwrite");
      const store = tx.objectStore("Tasks");
      store.delete(id);
      return tx.done;
    })
    .then(() => {
      getAllTasks();
    });
}

//Edit task
document.getElementById("tasks").addEventListener("click", (event) => {
  if (event.target.closest(".edit-btn")) {
    const taskId = Number(event.target.closest(".edit-btn").dataset.id);
    document.getElementById("addTask").value = "Update Task";
    dbPromise
      .then((db) => {
        const tx = db.transaction("Tasks", "readonly");
        const store = tx.objectStore("Tasks");
        return store.get(taskId);
      })
      .then((task) => {
        title.value = task.taskTilte;
        hours.value = task.hours;
        mins.value = task.mins;
        day.value = task.day;
        month.value = task.month;
        year.value = task.year;
        currentEditId = task.id;
      });
  }
});
///////////////////////////////////////NOTIFICATION//////////////////////////////////////////////////
document
  .getElementById("notification-btn")
  .addEventListener("click", (event) => {
    Notification.requestPermission((status) => {
      console.log("Notification Permission ", status);
    });
  });

window.addEventListener("load", (event) => {
  navigator.serviceWorker.register("serviceWorker.js");
  checkTaskNotifications();
});

function checkTaskNotifications() {
  dbPromise.then((db) => {
    const tx = db.transaction("Tasks", "readwrite");
    const store = tx.objectStore("Tasks");
    return store.getAll().then((tasks) => {
      const now = new Date();
      const currentDay = now.getDate();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      let notifiedTasks = 0;
      const allTasks = tasks.length;

      tasks.forEach((task) => {
        if (
          Number(task.day) === currentDay &&
          Number(task.month) === currentMonth &&
          Number(task.year) === currentYear &&
          Number(task.hours) === currentHour &&
          Number(task.mins) === currentMin &&
          !task.notified
        ) {
          notify(task.taskTilte);
          task.notified = true;
          store.put(task);
        }
      });
      tasks.forEach((task) => {
        task.notified ? notifiedTasks++ : notifiedTasks;
      });
      document.getElementById("tasks-count").textContent = `${notifiedTasks} ${
        allTasks === 1 ? "task" : "tasks"
      } notified from ${allTasks}`;
      getAllTasks();
      return tx.done;
    });
  });
}

function notify(message) {
  if (Notification.permission === "granted") {
    navigator.serviceWorker.ready.then((reg) => {
      reg.showNotification("Task Reminder", {
        body: `Your task "${message}" should be done now!`,
        icon: "assets/images/icon.png",
        badge: "images/todo-icon.png",
        tag: message,
        actions: [
          {
            action: "ok-action",
            title: "OK ✅",
          },
        ],
      });
    });
  }
}

setInterval(() => {
  if (Notification.permission === "granted") {
    checkTaskNotifications();
  }
}, 3000);
////////////////////////////////////////////Installation///////////////////////////////////////////
let deferredPrompt;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById("install-btn").style.display = "inline-block";
});

document.getElementById("install-btn").addEventListener("click", async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt = null;
  }
});
