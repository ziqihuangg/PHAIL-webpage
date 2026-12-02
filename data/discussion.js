/* =============================================================================
   PhAIL - things to discuss, one list per tab (data only; js/common/discussion.js draws it)
   -----------------------------------------------------------------------------
   Slide-style: a short title, the context in a line or two (enough to follow
   without having seen the page before), and what needs deciding (omit
   `decide` when nothing does). `points` adds labelled lines under the detail.
   Numbers are {tokens} computed on load (js/common/facts.js); {!text} is a
   number written on purpose. check.html fails on any other digit.
   Kept public: nothing internal. The whole meeting is 15 minutes, so keep
   each tab's list short. Delete an item once it is settled; running work
   goes in data/todo.js.
   ========================================================================== */

window.phailDiscussion = {
  meeting: "30 Sep 2026",

  scope: [
    {
      title: "What PhAIL is for",
      points: [
        ["Purpose", "Artificial Analysis gives language, image and video models one independent ranking; physical AI has none. PhAIL maps what physical AI benchmarks measure and turns their published results into one ranking, with capabilities scored separately."],
        ["Output", "This site: the scope map, the ranking, and a ledger of every cited number. A write-up of what models can and cannot do yet and which benchmarks are missing. Later, a composite benchmark built from the most informative tasks."],
        ["Audience", "People choosing a physical AI model for a task - robotics teams in labs and companies. Also model and benchmark builders, to see where models fail and which tests are missing."]
      ],
      decide: "Agree on purpose, outputs and audience - the rest of the site follows from them."
    },
    {
      title: "Reviewers for each domain",
      detail: "We wrote the domain definitions, chose the benchmarks and built the ranking ourselves, from papers and leaderboards. We need one or two people working in each domain - robotics, driving, drones, CAD, chip and board design, world models - to check three things: are the definitions right, is an important benchmark missing, and does the ranking match what they see in practice.",
      decide: "Who to ask in each domain, and by when?"
    },
    {
      title: "Capability boards: separate nodes or tags",
      detail: "Robotics is split by what the task needs - fixed-base manipulation (table-top, dexterous, industrial), moving-base manipulation (on wheels or on legs), navigation. Some boards instead test one capability - memory, long-horizon, safety, touch - with tasks from any category; for now they are the dashed nodes grouped under Capability boards. The alternative: tag every task on every board with the capabilities it needs, and score each capability across all boards, as RoboDojo already does with its five axes.",
      decide: "Keep the dashed nodes, or move to capability tags?"
    },
    {
      title: "Supporting capabilities stay out of the ranking",
      detail: "A board's layer is set by what it scores: an action goes to Execution, a manufactured design to Design, an answer, a generated video, or the commands of an LLM agent with no trained policy behind them to Supporting capabilities. So WorldLens, a driving world model, sits under Supporting (it scores generated video), and so does EmbodiedBench: its LLMs issue steps or gripper poses that the simulator carries out, and no robot policy is tested. Supporting boards test other kinds of models - video generators, LLMs, VLMs - than robot policies.",
      decide: "List Supporting boards but leave them out of the model ranking?"
    },
    {
      title: "The spatial board from 19 Sep",
      detail: "The 19 Sep review mentioned a spatial benchmark. The only one we found where the model acts is VABench (Sep 2026): general multimodal LLMs - not trained robot policies - find objects with a camera they move and write metric arm commands that a fixed controller executes in RoboTwin. No trained policy is tested, so it sits under Supporting capabilities with the other LLM and VLM agent boards; RoboSpatial, MV-RoboBench and Embodied3DBench only ask questions.",
      decide: "Is VABench the one meant, or which other?"
    },
    {
      title: "Next domains for the ledger",
      detail: "The ranking covers robotics only, because the ledger holds numbers for robotics boards only; driving, drones and design have none yet. Proposed first: CARLA Leaderboard (driving), Drone-Bench (drones), Parametric CAD Bench and CAD Arena (design) - each a live board run by its operator, the same kind the robotics ranking uses.",
      decide: "Agree on this order?"
    },
    {
      title: "Design-layer metrics",
      detail: "The metric glossary below the tree covers robotics only; design boards score voxel IoU, B-rep validity, DRC-clean routing, editability."
    }
  ],

  ranking: [
    {
      title: "Pairwise pooling as the headline",
      detail: "Models sit on different boards, so a weighted sum of raw scores rewards whoever entered easy boards. Try Method: Raw mean to see it.",
      decide: "Adopt pairwise pooling?"
    },
    {
      title: "Board weights",
      detail: "Now: difficulty × family share × evidence. Next: weight each board by how well the other boards predict it (RoboChallenge T30: {robotics.heldOutPct:robochallenge-t30}, a coin flip), or estimate difficulty and discrimination from the results themselves (IRT).",
      decide: "The rule, and a premium for real robots?"
    },
    {
      title: "Boards that disagree",
      detail: "RoboChallenge T30 and RoboDojo Real order their {robotics.tauN:robochallenge-t30/robodojo-real} shared models mostly oppositely (τ = {robotics.tau:robochallenge-t30/robodojo-real}, {robotics.tauOpposite:robochallenge-t30/robodojo-real} of {robotics.tauPairs:robochallenge-t30/robodojo-real} pairs reversed) - with so few models that alone could be chance, but the other boards also predict T30 no better than a coin flip (held-out check). The other measurable board pairs agree (τ {robotics.tauPositiveMin} to {robotics.tauPositiveMax}).",
      decide: "Keep, down-weight, or report beside the index?"
    },
    {
      title: "Anchor models on every board",
      detail: "{robotics.tauUnmeasured} of the {robotics.tauSharing} board pairs that share any model share fewer than {robotics.minShared}, so whether they agree cannot be measured, and the common scale rests on {robotics.multi} models that sit on two or more boards. {robotics.pivotName} is already on {robotics.pivotCoverage} of the {robotics.boards} boards. Asking every operator to run the same {!3-5} reference models would make agreement measurable and the index steadier.",
      decide: "Which reference models, and who asks the operators?"
    },
    {
      title: "A composite benchmark",
      detail: "Take the tasks that separate models best from each open board (RoboDojo, RoboTwin, LIBERO-Plus) and drop near-duplicates.",
      decide: "Start it?"
    },
    {
      title: "Agents vs post-trained policies",
      detail: "VLAs are fine-tuned on each board's own demos; frontier LLMs arrive zero-shot through a harness.",
      decide: "One index or two?"
    },
    {
      title: "Latency and cost",
      detail: "No benchmark-run board publishes model latency or hardware, so model size is the only proxy. PAW-GEN-10 reports task time and speed, but at a fixed {!30 Hz} control rate.",
      decide: "What to ask operators for?"
    },
    {
      title: "Validation",
      detail: "Live now: drop-one-board ranges, held-out accuracy, board agreement. Next: expert sanity check, internal cross-check, blinded re-runs.",
      decide: "What result would count as a failure?"
    },
    { title: "RoboLab: entrants trained on its own simulation, and models that sat high on one board",
      detail: "RoboLab marks entrants whose training used RoboLab or Isaac simulation data (HiDream-O1-Embodied, Atomic-WAM, BiMind v0.1); they are in the index and flagged in the Ledger. Adding RoboLab also moved models that rested on one board: DreamZero, first on RoboArena, is now {robotics.rank:dreamzero}.",
      decide: "Keep sim-trained RoboLab entries in the index, or only those the board marks as not trained on its simulation?" }
  ],

  physical: [
    { title: "The Embodied First Exam ranks few models",
      detail: "It ranks {physical.models:efe} models against {physical.models:cad} on the CAD Index, and only {physical.sharedWord} are on both. A model on one component gets zero for the other, so most models top out at half the index.",
      decide: "Ask the Embodied First Exam to run the CAD Index models (Claude Opus 5, GPT-5.6 Sol, the Grok models, Claude Fable 5.1)?" },
    { title: "Each component is scaled to its own best model",
      detail: "The best Embodied First Exam agent solves {physical.top:efe}% of the core tests and counts {!100}; so does the CAD Index top at {physical.top:cad}. A new leader on either component rescales every model on it.",
      decide: "Keep scaling to the top, or fix each component's scale (for example the share of tests solved as it stands)?" },
    { title: "Weights",
      detail: "Embodied First Exam {physical.weightPct:efe}, CAD Index {physical.weightPct:cad}.",
      decide: "Keep an equal split, or weight by how much each component covers?" }
  ],

  "physical-ranks": [
    { title: "Few models are ranked in more than one domain",
      detail: "Only {physicalRanks.sharedWord} models are in both the Robotics and the CAD Index, so the order between a robot policy and a CAD agent rests on them. The domain rankings fix {physicalRanks.decidedPct} of all pairs; the other {physicalRanks.openPct} are placed by each model's position in its own list.",
      decide: "Which boards should run the other domain's models - general models on robot boards, or robot models on CAD?" },
    { title: "Domains are weighted by their boards",
      detail: "Robotics carries {physicalRanks.weightPct:robotics} and CAD {physicalRanks.weightPct:cad}, because their indices use {physicalRanks.boards:robotics} and {physicalRanks.boards:cad} boards. The weight matters only where two domains disagree on a pair, and when a model in both is placed by its position.",
      decide: "Keep board counts, or give each domain an equal say?" }
  ],

  cad: [
    { title: "Many models rest on one board",
      detail: "Grok 4.6 and Grok 4.5 are only on BenchCAD 1.0 Vision2Code, the open-weight models only on 4DCodeBench, Mythos and older Claude models only on BenchCAD 1.0 Vision2Code. Their index is that board alone, read against the anchor models; only the three anchors are on all three boards, and the page opens on them.",
      decide: "Ask the boards to run the missing models, so more of them are compared across boards?" },
    { title: "BenchCAD 1.0 Vision2Code with tools is mostly vendor-reported",
      detail: "With tools, BenchCAD re-graded only Grok 4.5 and Grok 4.6; every other tool-use row is the model maker's own number, counted at half weight. The board is near the ceiling ({cad.bestPct:benchcad-vision2code} best), so it carries {cad.weightPct:benchcad-vision2code} of the weight.",
      decide: "Keep the vendor rows, or use BenchCAD 1.0 Vision2Code only where it re-graded?" },
    { title: "BenchCAD 2.0 Core decides the most",
      detail: "It leaves the most room at the top and carries {cad.weightPct:benchcad2-core} of the weight, from five models on {cad.trials:benchcad2-core} cases, each run at every reasoning effort; the index takes each model's best effort.",
      decide: "Weight boards by their number of cases as well as by headroom?" },
    { title: "4DCodeBench is not a CAD benchmark",
      detail: "It scores code that reconstructs dynamic scenes from video, and carries {cad.weightPct:4dcodebench} of the weight; its Scope entry sits under Supporting capabilities.",
      decide: "Keep it in the CAD Index, or give scene programs their own index?" },
    { title: "What the CAD Index does not measure yet",
      detail: "Editing as experts judge it (best model {ledger.best:neuralcad-edit}% accepted, human edits {!78%}), physics and tolerances. CADEngBench (physics) and RealCADBench (assemblies) are in the Ledger, but test older models; MARB is not transcribed.",
      decide: "Which boards next?" }
  ],

  ledger: [
    {
      title: "Live boards move",
      detail: "RoboDojo Sim gained three models and silently re-scored pi-0.5 in ten days.",
      decide: "Automate the reads; how often?"
    },
    {
      title: "Operator-run or team-submitted",
      detail: "Some “benchmark-run” rows were submitted by the model's own team; coverage of Simate-beta calls it self-reported.",
      decide: "Split the label in two?"
    },
    {
      title: "Saturated boards",
      detail: "LIBERO's best rows reach {ledger.best:libero}% and carry almost no ranking signal.",
      decide: "Hide them by default?"
    }
  ],

  charts: [
    {
      title: "Charts and the index",
      detail: "Each chart is one published table. The index uses only within-board comparisons - exactly what these charts show is meaningful."
    },
    {
      title: "What to chart next",
      detail: "Only PAW-GEN-10 publishes safety (safe failures, contact force) and speed next to success, for {ledger.models:paw-gen-10} models; no board publishes latency or cost. RoboDojo's capability axes are the richest data today."
    }
  ],

  astra: [
    {
      title: "An agent lane",
      detail: "{ledger.rank:robodojo-sim:gpt6_astra} in simulation through a harness; the real-robot run was halted for safety.",
      decide: "Should safety gate a ranking?"
    },
    {
      title: "Overlap with the MIT CSAIL survey",
      detail: "It tracks many of the same Astra sources. Comparison on the Related work tab."
    }
  ]
};
