import { Plan3dMaison } from "./card.js";
import { Plan3dMaisonEditor } from "./editor.js";

const define = (tag, cls) => { if (!customElements.get(tag)) customElements.define(tag, cls); };
define("plan-3d-maison", Plan3dMaison);
define("plan-3d-maison-editor", Plan3dMaisonEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "plan-3d-maison")) window.customCards.push({ type: "plan-3d-maison", name: "Plan 3D Maison", description: "Ton logement en 3D : lampes, températures et personnes dans leur pièce.", preview: true, documentationURL: "https://github.com/Dujonkev/plan-3d-maison" });
