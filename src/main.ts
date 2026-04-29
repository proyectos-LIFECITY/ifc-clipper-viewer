import * as THREE from "three";
import * as OBC from "@thatopen/components";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🔧 CONFIG — Cambia esta URL por tu modelo IFC o .frag
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const MODEL_URL =
  "https://thatopen.github.io/engine_components/resources/ifc/school_str.ifc";

// Detectar si es .frag o .ifc
const IS_FRAG = MODEL_URL.endsWith(".frag");

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DOM refs
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const container = document.getElementById("container")!;
const statusMsg = document.getElementById("status-msg")!;
const toolbarActions = document.getElementById("toolbar-actions")!;

// ── Loading overlay
const overlay = document.createElement("div");
overlay.id = "loading-overlay";
overlay.innerHTML = `
  <div class="loader-spinner"></div>
  <div class="loader-text">Cargando modelo IFC…</div>
`;
container.appendChild(overlay);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🌍 Scene setup
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const components = new OBC.Components();

const worlds = components.get(OBC.Worlds);
const world = worlds.create<
  OBC.SimpleScene,
  OBC.OrthoPerspectiveCamera,
  OBC.SimpleRenderer
>();

world.scene = new OBC.SimpleScene(components);
world.scene.setup();
world.scene.three.background = new THREE.Color(0x0d1117);

world.renderer = new OBC.SimpleRenderer(components, container);
world.camera = new OBC.OrthoPerspectiveCamera(components);

components.init();

// Grid
const grids = components.get(OBC.Grids);
const grid = grids.create(world);
grid.config.color = new THREE.Color(0x1c2128);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📦 Fragments Manager
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const fragments = components.get(OBC.FragmentsManager);

async function setupFragments() {
  const workerUrl = await OBC.FragmentsManager.getWorker();
  fragments.init(workerUrl);

  world.camera.controls.addEventListener("update", () =>
    fragments.core.update()
  );

  world.onCameraChanged.add((camera) => {
    for (const [, model] of fragments.list) {
      model.useCamera(camera.three);
    }
    fragments.core.update(true);
  });

  fragments.list.onItemSet.add(({ value: model }) => {
    model.useCamera(world.camera.three);
    world.scene.three.add(model.object);
    fragments.core.update(true);
  });

  // Remove z-fighting
  fragments.core.models.materials.list.onItemSet.add(
    ({ value: material }) => {
      if (!("isLodMaterial" in material && material.isLodMaterial)) {
        material.polygonOffset = true;
        material.polygonOffsetUnits = 1;
        material.polygonOffsetFactor = Math.random();
      }
    }
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ✂️ Clipper
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const casters = components.get(OBC.Raycasters);
casters.get(world);

const clipper = components.get(OBC.Clipper);
clipper.enabled = true;

// Doble clic → crear plano
container.ondblclick = () => {
  if (clipper.enabled) {
    clipper.create(world);
  }
};

// Delete/Backspace → eliminar plano bajo el mouse
window.onkeydown = (event) => {
  if (event.code === "Delete" || event.code === "Backspace") {
    if (clipper.enabled) {
      clipper.delete(world);
    }
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🛠️ Toolbar buttons
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function createBtn(
  label: string,
  icon: string,
  onClick: () => void,
  className = ""
) {
  const btn = document.createElement("button");
  btn.className = `btn ${className}`;
  btn.innerHTML = `${icon}<span>${label}</span>`;
  btn.addEventListener("click", onClick);
  toolbarActions.appendChild(btn);
  return btn;
}

function divider() {
  const d = document.createElement("div");
  d.className = "btn-divider";
  toolbarActions.appendChild(d);
}

// Scissors icon
const iconClip = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`;
const iconEye = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const iconTrash = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
const iconOrtho = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="12" y1="3" x2="12" y2="21"/></svg>`;
const iconPersp = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`;

// Toggle clipper
const clipBtn = createBtn("Clipper", iconClip, () => {
  clipper.enabled = !clipper.enabled;
  clipBtn.classList.toggle("active", clipper.enabled);
});
clipBtn.classList.add("active");

// Toggle visibility
const visBtn = createBtn("Planos", iconEye, () => {
  for (const [, clipping] of clipper.list) {
    clipping.enabled = !clipping.enabled;
  }
  visBtn.classList.toggle("active");
});

// Delete all
createBtn(
  "Borrar todo",
  iconTrash,
  () => {
    clipper.deleteAll();
  },
  "danger"
);

divider();

// Perspective / Ortho toggle
let isPerspective = true;
const camBtn = createBtn("Perspectiva", iconPersp, () => {
  if (isPerspective) {
    world.camera.projection.set("Orthographic");
    camBtn.innerHTML = `${iconOrtho}<span>Ortográfica</span>`;
  } else {
    world.camera.projection.set("Perspective");
    camBtn.innerHTML = `${iconPersp}<span>Perspectiva</span>`;
  }
  isPerspective = !isPerspective;
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📂 Load model
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function loadModel() {
  await setupFragments();

  statusMsg.textContent = "Descargando modelo…";
  const file = await fetch(MODEL_URL);
  const data = await file.arrayBuffer();

  if (IS_FRAG) {
    // Cargar directamente como fragments
    statusMsg.textContent = "Cargando fragments…";
    const modelId = MODEL_URL.split("/").pop()?.split(".").shift() ?? "model";
    await fragments.core.load(data, { modelId });
  } else {
    // Convertir IFC → Fragments
    statusMsg.textContent = "Convirtiendo IFC → Fragments…";
    const ifcLoader = components.get(OBC.IfcLoader);
    await ifcLoader.setup({
      autoSetWasm: false,
      wasm: {
        path: "https://unpkg.com/web-ifc@0.0.77/",
        absolute: true,
      },
    });

    const buffer = new Uint8Array(data);
    await ifcLoader.load(buffer, false, "model");
  }

  // Ajustar cámara al modelo
  await world.camera.controls.setLookAt(68, 23, -8.5, 21.5, -5.5, 23);

  // Ocultar overlay
  overlay.classList.add("hidden");
  statusMsg.textContent = "Modelo cargado";
  statusMsg.classList.add("ready");
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🚀 Init
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
loadModel().catch((err) => {
  console.error("Error loading model:", err);
  statusMsg.textContent = `Error: ${err.message}`;
  const loaderText = overlay.querySelector(".loader-text");
  if (loaderText) loaderText.textContent = "Error cargando modelo";
});
