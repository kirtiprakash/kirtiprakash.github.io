(() => {
  const link = document.querySelector("[data-micrograph]");
  const figure = document.getElementById("micrograph-dialog");
  if (link && figure && typeof figure.showModal === "function") {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      figure.showModal();
    });
    figure.addEventListener("click", (event) => {
      if (event.target !== figure) return;
      const { left, top, right, bottom } = figure.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) figure.close();
    });
  }

  // In-page navigation must also dismiss the fixed mobile menu.
  const menu = document.querySelector("#navbarNav");
  const toggle = document.querySelector('[aria-controls="navbarNav"]');
  menu?.addEventListener("click", (event) => {
    const destination = event.target.closest("a");
    if (!destination || !menu.classList.contains("show")) return;
    if (destination.pathname === location.pathname && destination.hash) toggle.click();
  });
})();
