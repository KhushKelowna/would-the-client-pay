// Shows one case at a time. Without this script, all cases and answers are visible.
{
  const cases = [...document.querySelectorAll("[data-case]")];
  const steps = document.querySelector(".steps");
  const show = (index) => {
    cases.forEach((item, i) => (item.hidden = i !== index));
    [...steps.children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  };
  cases.forEach((item, index) => {
    const step = document.createElement("button");
    step.type = "button";
    step.textContent = item.dataset.case;
    step.addEventListener("click", () => show(index));
    steps.append(step);

    const answer = item.querySelector(".answer");
    const actions = item.querySelector(".act");
    const verdict = item.querySelector(".verdict");
    answer.hidden = true;
    actions.hidden = false;
    for (const button of actions.children) {
      button.addEventListener("click", () => {
        const right = (button.dataset.pay === "yes") === (item.dataset.correct === "yes");
        verdict.textContent = right ? "You were right." : "Not this time.";
        answer.hidden = false;
        actions.hidden = true;
        verdict.focus();
      });
    }
  });
  show(0);
}
