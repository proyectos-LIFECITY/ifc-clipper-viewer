import * as THREE from "three";
import * as OBC from "@thatopen/components";
import * as BUI from "@thatopen/ui";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🔧 Modelo IFC — Data AEC Engineering / FLORENTINO
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const MODEL_URL = "/florentino.ifc";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UI Manager (That Open)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BUI.Manager.init();

const container = document.getElementById("container") as HTMLElement;
const fileInput = document.getElementById("file-input") as HTMLInputElement;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🌍 Scene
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

const grids = components.get(OBC.Grids);
const grid = grids.create(world);
grid.config.color = new THREE.Color(0x1c2128);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📦 Fragments
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const fragments = components.get(OBC.FragmentsManager);

async function setupFragments() {
  const workerUrl = await OBC.FragmentsManager.getWorker();
  fragments.init(workerUrl);

  world.camera.controls.addEventListener("update", () =>
    fragments.core.update()
  );

  world.onCameraChanged.add((camera) => {
    for (const [, model] of fragments.list) model.useCamera(camera.three);
    fragments.core.update(true);
  });

  fragments.list.onItemSet.add(({ value: model }) => {
    model.useCamera(world.camera.three);
    world.scene.three.add(model.object);
    fragments.core.update(true);
  });

  fragments.core.models.materials.list.onItemSet.add(({ value: material }) => {
    if (!("isLodMaterial" in material && material.isLodMaterial)) {
      material.polygonOffset = true;
      material.polygonOffsetUnits = 1;
      material.polygonOffsetFactor = Math.random();
    }
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ✂️ Clipper — doble clic crea, Delete elimina
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const casters = components.get(OBC.Raycasters);
casters.get(world);

const clipper = components.get(OBC.Clipper);
clipper.enabled = true;
clipper.visible = true;

container.addEventListener("dblclick", () => {
  if (clipper.enabled) clipper.create(world);
});

window.addEventListener("keydown", (e) => {
  if ((e.code === "Delete" || e.code === "Backspace") && clipper.enabled) {
    clipper.delete(world);
  }
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🛠️ Panel UI con That Open (BUI)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const statusState = { msg: "Inicializando…", ready: false };

function updatePanel() {
  panelContainer.innerHTML = "";
  panelContainer.append(buildPanel());
}

const panel = () => BUI.Component.create<BUI.PanelSection>(() => {
  return BUI.html`
    <bim-panel label="Data AEC Engineering" class="dae-panel">
      <bim-panel-section label="Modelo" icon="mdi:cube-outline" fixed>
        <bim-label style="white-space:normal">
          ${statusState.ready ? "✓ " : "⏳ "} ${statusState.msg}
        </bim-label>
        <bim-button
          label="Abrir IFC local"
          icon="mdi:folder-open"
          @click=${() => fileInput.click()}
        ></bim-button>
        <bim-button
          label="Encuadrar modelo"
          icon="mdi:fit-to-page-outline"
          @click=${async () => {
            const box = new THREE.Box3();
            for (const [, m] of fragments.list) box.expandByObject(m.object);
            if (!box.isEmpty()) {
              const c = new THREE.Vector3();
              const s = new THREE.Vector3();
              box.getCenter(c);
              box.getSize(s);
              const d = Math.max(s.x, s.y, s.z) * 1.6;
              await world.camera.controls.setLookAt(
                c.x + d, c.y + d * 0.6, c.z + d, c.x, c.y, c.z
              );
            }
          }}
        ></bim-button>
      </bim-panel-section>

      <bim-panel-section label="Clipper" icon="mdi:scissors-cutting" fixed>
        <bim-checkbox
          label="Activar clipper"
          ?checked=${clipper.enabled}
          @change=${(e: any) => { clipper.enabled = e.target.value; }}
        ></bim-checkbox>
        <bim-checkbox
          label="Mostrar planos"
          ?checked=${clipper.visible}
          @change=${(e: any) => {
            clipper.visible = e.target.value;
            for (const [, c] of clipper.list) c.visible = e.target.value;
          }}
        ></bim-checkbox>
        <bim-number-input
          slider label="Tamaño plano" min="0.5" max="10" step="0.1" value="5"
          @change=${(e: any) => { (clipper as any).size = e.target.value; }}
        ></bim-number-input>
        <bim-color-input
          label="Color plano" color="#3fb950"
          @input=${(e: any) => {
            const mat = (clipper as any).material;
            if (mat?.color) mat.color.set(e.target.color);
          }}
        ></bim-color-input>
        <bim-button
          label="Borrar todos los planos"
          icon="mdi:delete-outline"
          @click=${() => clipper.deleteAll()}
        ></bim-button>
        <bim-label style="font-size:11px;opacity:0.7;white-space:normal">
          Doble clic en una superficie → crear plano · Delete → borrar plano bajo el cursor
        </bim-label>
      </bim-panel-section>

      <bim-panel-section label="Cámara" icon="mdi:camera-outline" fixed>
        <bim-button
          label="Perspectiva"
          @click=${() => world.camera.projection.set("Perspective")}
        ></bim-button>
        <bim-button
          label="Ortográfica"
          @click=${() => world.camera.projection.set("Orthographic")}
        ></bim-button>
        <bim-button
          label="Vista Top"
          @click=${async () => {
            const box = new THREE.Box3();
            for (const [, m] of fragments.list) box.expandByObject(m.object);
            const c = new THREE.Vector3();
            box.getCenter(c);
            const s = new THREE.Vector3();
            box.getSize(s);
            const d = Math.max(s.x, s.y, s.z) * 1.5;
            await world.camera.controls.setLookAt(c.x, c.y + d, c.z, c.x, c.y, c.z);
          }}
        ></bim-button>
      </bim-panel-section>
    </bim-panel>
  `;
});

const buildPanel = panel;
const panelContainer = document.createElement("div");
panelContainer.id = "panel-container";
document.body.appendChild(panelContainer);
updatePanel();

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📂 Load
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function loadFromBuffer(data: ArrayBuffer, name: string) {
  for (const [id] of fragments.list) {
    try { await fragments.core.disposeModel(id); } catch {}
  }

  const modelId = name.replace(/\.[^.]+$/, "");
  const isFrag = name.toLowerCase().endsWith(".frag");

  if (isFrag) {
    statusState.msg = "Cargando .frag…";
    updatePanel();
    await fragments.core.load(data, { modelId });
  } else {
    statusState.msg = "Convirtiendo IFC → Fragments…";
    updatePanel();
    const ifcLoader = components.get(OBC.IfcLoader);
    await ifcLoader.setup({
      autoSetWasm: false,
      wasm: { path: "https://unpkg.com/web-ifc@0.0.77/", absolute: true },
    });
    const buffer = new Uint8Array(data);
    await ifcLoader.load(buffer, false, modelId);
  }

  // Encuadrar
  const box = new THREE.Box3();
  for (const [, m] of fragments.list) box.expandByObject(m.object);
  if (!box.isEmpty()) {
    const c = new THREE.Vector3();
    const s = new THREE.Vector3();
    box.getCenter(c);
    box.getSize(s);
    const d = Math.max(s.x, s.y, s.z) * 1.6;
    await world.camera.controls.setLookAt(
      c.x + d, c.y + d * 0.6, c.z + d, c.x, c.y, c.z
    );
  }

  statusState.msg = `Modelo cargado: ${name}`;
  statusState.ready = true;
  updatePanel();
}

async function init() {
  await setupFragments();
  statusState.msg = "Descargando modelo Florentino…";
  updatePanel();
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`No se pudo descargar (${res.status})`);
  const data = await res.arrayBuffer();
  await loadFromBuffer(data, "FLORENTINO 2025.ifc");
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  statusState.ready = false;
  statusState.msg = `Leyendo ${file.name}…`;
  updatePanel();
  const data = await file.arrayBuffer();
  await loadFromBuffer(data, file.name);
});

container.addEventListener("dragover", (e) => {
  e.preventDefault();
  container.classList.add("dragging");
});
container.addEventListener("dragleave", () => container.classList.remove("dragging"));
container.addEventListener("drop", async (e) => {
  e.preventDefault();
  container.classList.remove("dragging");
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  statusState.ready = false;
  statusState.msg = `Leyendo ${file.name}…`;
  updatePanel();
  const data = await file.arrayBuffer();
  await loadFromBuffer(data, file.name);
});

init().catch((err) => {
  console.error(err);
  statusState.msg = `Error: ${err.message}. Usa "Abrir IFC local"`;
  updatePanel();
});
