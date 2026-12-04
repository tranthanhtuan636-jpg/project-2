const counterValueEl = document.getElementById("counterValue");
const incrementBtn = document.getElementById("incrementBtn");
const decrementBtn = document.getElementById("decrementBtn");
const resetBtn = document.getElementById("resetBtn");

const noteForm = document.getElementById("noteForm");
const noteInput = document.getElementById("noteInput");
const noteList = document.getElementById("noteList");

let count = 0;

function renderCounter() {
  counterValueEl.textContent = String(count);
}

incrementBtn.addEventListener("click", () => {
  count += 1;
  renderCounter();
});

decrementBtn.addEventListener("click", () => {
  count -= 1;
  renderCounter();
});

resetBtn.addEventListener("click", () => {
  count = 0;
  renderCounter();
});

noteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = noteInput.value.trim();
  if (!text) return;

  const item = document.createElement("li");
  const label = document.createElement("span");
  label.textContent = text;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "secondary";
  removeBtn.textContent = "Xóa";
  removeBtn.addEventListener("click", () => item.remove());

  item.append(label, removeBtn);
  noteList.appendChild(item);
  noteInput.value = "";
  noteInput.focus();
});
