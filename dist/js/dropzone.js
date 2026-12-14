// Dropzone: a <label class="dropzone"> holding a real <input type="file">.
// Dragging files over it sets data-over; dropping puts them in the input
// (the browser does that natively, since the input covers the label); the
// chosen files are listed in the .dropzone-files list named by
// data-files="id" (name and size).

const size = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);

document.addEventListener("dragenter", (e) => e.target.closest?.(".dropzone")?.setAttribute("data-over", ""));
document.addEventListener("dragleave", (e) => {
  const z = e.target.closest?.(".dropzone");
  if (z && !z.contains(e.relatedTarget)) z.removeAttribute("data-over");
});
document.addEventListener("drop", (e) => e.target.closest?.(".dropzone")?.removeAttribute("data-over"));
document.addEventListener("change", (e) => {
  const input = e.target;
  const z = input.closest?.(".dropzone");
  if (!z || input.type !== "file") return;
  const list = z.dataset.files && document.getElementById(z.dataset.files);
  if (!list) return;
  list.replaceChildren(...[...input.files].map((f) => {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = f.name;
    const s = document.createElement("span");
    s.textContent = size(f.size);
    li.append(name, s);
    return li;
  }));
});
