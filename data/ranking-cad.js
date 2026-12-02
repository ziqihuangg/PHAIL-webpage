/* =============================================================================
   PhAIL - CAD Index configuration (data only)
   -----------------------------------------------------------------------------
   The same engine and page as the Robotics Index (js/engine/ranking-engine.js,
   js/pages/ranking.js), with its own boards, knobs and default method.

   Since 2026-10-21 (Ziqi): the index is a normalized weighted average over
   three boards - BenchCAD 1.0 Vision2Code, BenchCAD 2.0 Core and
   4DCodeBench - of every model already on them.
     1. Score per board: each model's best entry (best effort / harness) on
        the board's headline metric. BenchCAD 1.0 is read with tools, the
        agentic setting the other two boards also use.
     2. Anchors: the models with a score on all three boards (recomputed on
        every load). On each board, 100 = the anchors' mean score there.
     3. Normalized score = score / that mean x 100.
     4. Board weight = its room at the top, 1 - best / 100, so the saturated
        BenchCAD 1.0 counts little; vendor-reported rows count half.
     5. Index = weighted mean of a model's normalized scores over the boards
        it is on.
   Same day, also tried and kept as switches (Method): a plain weighted
   average of raw scores ("swa"; with `requireAll` it ranks only models on all
   three boards) and the pairwise fit, which drives the agreement and
   held-out diagnostics. 4DCodeBench scores dynamic scene programs, not
   manufacturable parts; it is here at Ziqi's request.
   ========================================================================== */

window.phailCadRanking = {
  version: "v1.4 draft",
  updated: "2026-10-21",
  indexName: "PhAIL CAD Index (draft)",
  tasks: ["cad", "scenecode"],
  scopeDomains: ["mechanical"],
  /* this index opens on its own method; the Robotics Index keeps pairwise */
  defaults: { method: "nwa", coverage: "3" },
  /* only for the score-average switch: rank only models with a score on every board */
  requireAll: true,
  /* chart: the index beside each board's own ranking (js/pages/rank-compare.js) */
  compareView: true,
  /* all entries are general models driving a harness, and none runs on a
     robot, so the Sim / Real and policy / agent switches do not apply */
  controls: ["coverage", "weighting", "evidence", "method"],
  /* the line under the title: just the boards' short names */
  scopeLine: "boards",

  boards: {
    /* the board's re-graded rows plus the rows vendors report (* on the board), at half weight */
    "benchcad-vision2code":  { label: "BenchCAD 1.0 Vision2Code", short: "BenchCAD 1.0", groups: ["benchcad-vision2code-vendor"], trials: 1000, family: "benchcad", metric: "iouTools", scopeTask: "cad-part", run: "agentic" },   /* stand-in */
    "benchcad2-core":        { label: "BenchCAD 2.0 Core", short: "BenchCAD 2.0", trials: 100, family: "benchcad2", metric: "score", scopeTask: "cad-assembly", run: "agentic" },
    "4dcodebench":           { label: "4DCodeBench", short: "4DCodeBench", trials: 200, family: "fourdcode", metric: "overall", scopeTask: "scene-code", run: "agentic" }
  },

  outOfIndex: {
    "paramcad-v3": { label: "Parametric CAD Bench V3",
      reason: "Left out when the index moved to BenchCAD 1.0 Vision2Code, BenchCAD 2.0 Core and 4DCodeBench (Ziqi, 2026-10-21). Its Create, Create + Edit and drawing scores still feed the Text, Edit and Drawings columns under Capabilities." },
    "cad-arena": { label: "CAD Arena",
      reason: "Left out when the index moved to BenchCAD 1.0 Vision2Code, BenchCAD 2.0 Core and 4DCodeBench (Ziqi, 2026-10-21). It still feeds the Drawings column under Capabilities." },
    "cadgenbench-validated": { label: "CADGenBench (validated)",
      reason: "Left out when the index moved to BenchCAD 1.0 Vision2Code, BenchCAD 2.0 Core and 4DCodeBench (Ziqi, 2026-10-21). Its baseline-harness rows still feed the Edit and Drawings columns under Capabilities." },
    "cadbench-mit-image": { label: "CADBench (MIT), image-to-CAD systems",
      reason: "Not one of the index's three boards. Its scores still feed the Drawings column under Capabilities." },
    "cadworld": "The only board that runs a whole CAD workflow through the screen; not one of the index's three boards. It defines the Workflow column under Capabilities.",
    "benchcad-codeedit": { label: "BenchCAD Code Edit",
      reason: "An editing task, used for the Edit column under Capabilities rather than the overall index." },
    "cadbench-mit-mesh": { label: "CADBench (MIT), mesh-to-CAD systems",
      reason: "Mesh-to-CAD specialists: they read a 3D mesh, not an image or a drawing, and none of them appears on another board." },
    "neuralcad-edit": "Its three models are on no other CAD board, so it adds no comparison between models. Its expert-acceptance result is shown under Model gaps.",
    "realcad-part": { label: "RealCADBench, parts (paper)",
      reason: "A paper table, not one of the index's three boards; a quarter of its score is a model acting as judge." },
    "realcad-assembly": { label: "RealCADBench, assemblies (paper)",
      reason: "A stratified study of a few assemblies, mixing single-shot models with two agent set-ups. Shown under Model gaps." },
    "cadengbench-p": { label: "CADEngBench, parametric parts (paper)",
      reason: "Its models are a generation behind the index boards. It is the only set with a finite-element check; that is shown under Model gaps." },
    "cadengbench-a": { label: "CADEngBench, assembly joints (paper)",
      reason: "Same models as its parametric part. Shown under Model gaps." },
    "muse": { label: "MUSE (paper)",
      reason: "Scored by a model acting as judge, which is also one of the models judged." }
  },

  /* BenchCAD's vendor rows are already pooled into its board (`groups`) */
  paper: { trials: 1000, exclude: ["benchcad"] },
  evidenceWeight: { benchmark: 1, thirdParty: 0.5, model: 0.5 },
  neutralDifficulty: 0.5,
  minDifficulty: 0.02,
  prior: 0.1,
  agents: [],
  minSharedForTau: 4,

  capabilities: [
    { id: "text", name: "Create from text", short: "Text", icon: "pencil-ruler", definedBy: "Parametric CAD Bench (its own task category)",
      sources: [{ board: "paramcad-v3", label: "Parametric CAD Bench V3", field: "create", trials: 30, what: "Parametric CAD Bench \u201cCreate\u201d: {!30} parts described in words" }] },
    { id: "edit", name: "Edit a model", short: "Edit", icon: "wrench", definedBy: "PhAIL, joining three boards' editing tasks",
      sources: [
        { board: "paramcad-v3", label: "Parametric CAD Bench V3", field: "createEdit", trials: 30, what: "Parametric CAD Bench \u201cCreate + Edit\u201d: {!30} tasks, build a part then change it" },
        { board: "cadgenbench-validated", label: "CADGenBench", harness: ["baseline", "product"], field: "editing", trials: 32, what: "CADGenBench editing: {!32} drawing revisions applied to a supplied STEP model" },
        { board: "benchcad-codeedit", label: "BenchCAD Code Edit", family: "benchcad", field: "accuracy", trials: 748, what: "BenchCAD Code Edit: {!748} CadQuery programs, each with an edit instruction" }] },
    { id: "drawings", name: "From drawings or views", short: "Drawings", icon: "drafting-compass", definedBy: "PhAIL, joining five boards' drawing- or image-to-CAD tasks",
      sources: [
        { board: "paramcad-v3", label: "Parametric CAD Bench V3", field: "image", trials: 40, what: "Parametric CAD Bench \u201cImage-to-CAD\u201d: {!40} engineering drawings" },
        { board: "cad-arena", label: "CAD Arena", trials: 90, what: "CAD Arena: {!18} drawings rebuilt in {!5} commercial CAD tools" },
        { board: "benchcad-vision2code", field: "iouTools", what: "BenchCAD 1.0 Vision2Code: four orthographic views to CadQuery code, with a Python sandbox" },
        { board: "cadbench-mit-image", label: "CADBench (MIT)", trials: 1000, what: "CADBench (MIT): images to CAD programs, {!6} families" },   /* stand-in */
        { board: "cadgenbench-validated", label: "CADGenBench", harness: ["baseline", "product"], field: "generation", trials: 49, what: "CADGenBench generation: {!49} engineering drawings to STEP models" }] },
    { id: "workflow", name: "Whole workflow in the CAD program", short: "Workflow", icon: "cog", definedBy: "CADWorld (the whole board)",
      sources: [{ board: "cadworld", label: "CADWorld", trials: 200, what: "CADWorld: {!200} FreeCAD tasks operated through the screen" }] }
  ],

  gaps: [
    { kind: "level", name: "Create a part from text", asks: "{!30} FreeCAD parts described in words; every stated dimension is checked.",
      boards: ["paramcad-v3"], field: "create" },
    { kind: "level", name: "Edit a model", asks: "Carry out a requested change to a part: after building it, on a supplied model, or in its CAD program.",
      boards: ["paramcad-v3", "cadgenbench-validated", "benchcad-codeedit"], fields: { "paramcad-v3": "createEdit", "cadgenbench-validated": "editing", "benchcad-codeedit": "accuracy" } },
    { kind: "level", name: "Rebuild from a drawing", asks: "Engineering drawings or rendered views in, a CAD model or CAD code out.",
      boards: ["paramcad-v3", "cad-arena", "cadgenbench-validated", "benchcad-vision2code", "cadbench-mit-image"], fields: { "paramcad-v3": "image", "cad-arena": "score", "cadgenbench-validated": "generation", "benchcad-vision2code": "iou", "cadbench-mit-image": "iou" } },
    { kind: "level", name: "Whole workflow in the CAD program", asks: "Sketch, model, assemble, make toolpaths, run simulations and drawings in FreeCAD through the screen.",
      boards: ["cadworld"], field: "success" },
    { kind: "level", name: "Assemble parts", asks: "Find how two parts join (entity pair and joint type), or build a whole assembly from parts.",
      boards: ["cadengbench-a", "realcad-assembly"], fields: { "cadengbench-a": "typed1", "realcad-assembly": "pa" } },
    { kind: "level", name: "Physics: the part behaves like the reference", asks: "A finite-element solve (stress, deformation, compliance) on the generated part agrees with the same solve on the reference.",
      boards: ["cadengbench-p"], field: "l3pair" },
    { kind: "level", name: "Edits an expert would accept", asks: "Designers' edit requests on existing models, judged by experts (human edits: {!78%} accepted).",
      boards: ["neuralcad-edit"], field: "accept" }
  ],

  /* the x-axis next to the index: what a result costs, where boards say */
  cost: { board: "4dcodebench", field: "costPerTask", label: "USD per task on 4DCodeBench (the run the index uses)" },

  factors: [
    { name: "Saturation", why: "A board the field has nearly solved barely separates models.", data: "Each board is weighted by the room its best entry leaves: BenchCAD 1.0 Vision2Code ({cad.bestPct:benchcad-vision2code} best) counts {cad.weightPct:benchcad-vision2code}.", status: "used" },
    { name: "Board difficulty and scale", why: "A score of {!50} means little until you know what others reach on that board.", data: "Each board is read relative to the anchor models, the models on every board.", status: "used" },
    { name: "Coverage", why: "A model on one board rests on that board alone.", data: "The Boards column and the drop-one ranges; Show = {!3}+ boards by default.", status: "beside" },
    { name: "Harness and effort", why: "The same model scores differently with another agent harness or effort level.", data: "Each model's best row on each board (often its highest effort).", status: "used" },
    { name: "Evidence class", why: "A vendor's own number on its own subset is a different claim from a board's own run.", data: "BenchCAD's vendor-reported rows count half.", status: "used" },
    { name: "Sampling noise", why: "Small boards rank by luck at the margin.", data: "Not in the average; the pairwise switch uses each board's case count.", status: "toggle" },
    { name: "Cost", why: "What a result costs to get.", data: "BenchCAD 2.0 and 4DCodeBench publish cost per case or task.", status: "beside" },
    { name: "Editability and design intent", why: "A part that looks right can still be impossible to change.", data: "CAD Arena scores editability; neuralCAD-Edit asks experts.", status: "beside" },
    { name: "Physics and manufacturability", why: "Whether the part works: DFM rules, stress, assembly.", data: "CADEngBench checks DFM rules and runs a finite-element solve; in the Ledger and under Model gaps, but its models are a generation behind. MARB is not transcribed.", status: "beside" },
    { name: "Tolerances and standard parts", why: "What engineers do every day.", data: "No public benchmark found.", status: "missing" }
  ]
};
