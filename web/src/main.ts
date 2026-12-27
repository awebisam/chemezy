import "@fontsource-variable/familjen-grotesk";
import "./style.css";
import { getChemicals, react, type Chemical, type Reaction } from "./api";
import type { Bottle } from "./bottle";
import { Lab } from "./lab";

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const title = find("title");
const equation = find("equation");
const explanation = find("explanation");
const shelf = find("shelf");
const emptyButton = find<HTMLButtonElement>("empty");

/** Writes H2O as H₂O, and leaves the 2 in "2 NaOH" alone. */
const subscripts = (formula: string) =>
  formula.replace(/(?<=[A-Za-z)])\d/g, (digit) => "₀₁₂₃₄₅₆₇₈₉"[Number(digit)]);

function say(heading: string, formula = "", detail = "") {
  title.textContent = heading;
  equation.textContent = subscripts(formula);
  explanation.textContent = detail;
}

function headline(reaction: Reaction): string {
  if (!reaction.equation) return "No reaction";
  const seen = reaction.effects.map((effect) => {
    switch (effect.type) {
      case "bubbles":
        return "it fizzes";
      case "heat":
        return `it warms by ${effect.degrees_celsius} °C`;
      case "solid":
        return "a solid forms";
    }
  });
  const sentence = seen.join(" and ") || "it reacts, invisibly";
  return sentence[0].toUpperCase() + sentence.slice(1);
}

function start(lab: Lab) {
  let poured: Chemical[] = [];
  let busy = false;

  const buttons = lab.bottles.map((bottle) => {
    const button = document.createElement("button");
    const formula = document.createElement("strong");
    const name = document.createElement("span");
    formula.textContent = subscripts(bottle.chemical.formula);
    name.textContent = bottle.chemical.name;
    button.append(formula, name);
    button.addEventListener("click", () => run(() => pour(bottle)));
    shelf.append(button);
    return button;
  });

  /** Runs one action at a time, and keeps the buttons in step with it. */
  async function run(action: () => Promise<void>) {
    if (busy) return;
    busy = true;
    showButtons();
    try {
      await action();
    } catch (error) {
      console.error(error);
      say("The server did not answer", "", "Check that it is running, then empty the beaker and try again.");
    }
    busy = false;
    showButtons();
  }

  function showButtons() {
    for (const button of buttons) button.disabled = busy || poured.length === 2;
    emptyButton.hidden = busy || poured.length === 0;
  }

  async function pour(bottle: Bottle) {
    const { chemical } = bottle;
    poured.push(chemical);
    await bottle.pour(() => lab.beaker.fill(chemical.color, Math.sign(bottle.home.x)));

    const [first, second] = poured;
    if (!second) {
      say(`${first.name} is in`, "", "Now pick a second bottle.");
      return;
    }
    const reaction = await react(first, second);
    say(headline(reaction), reaction.equation ?? "", reaction.explanation);
    await Promise.all(reaction.effects.map((effect) => lab.beaker.play(effect)));
  }

  emptyButton.addEventListener("click", () => {
    poured = [];
    lab.beaker.empty();
    say("Pour two bottles into the beaker");
    showButtons();
  });

  lab.onFrame = () => {
    lab.bottles.forEach((bottle, i) => {
      const spot = lab.toPage(bottle.home.clone().setZ(bottle.home.z + 0.75));
      buttons[i].style.transform = `translate(${spot.x}px, ${spot.y}px) translateX(-50%)`;
    });
  };
}

try {
  start(await Lab.open(find<HTMLCanvasElement>("scene"), await getChemicals()));
} catch (error) {
  console.error(error);
  say("The lab could not open", "", "Check that the Rust server is running, then reload the page.");
}
