import type {
  AppState,
  BehavioralItem,
  CourseItem,
  DrillItem,
  Pillar,
  PillarItem,
  ProjectItem,
  Settings,
  SystemDesignItem,
} from "../types";
import { toDateOnly } from "../lib/date";

export function defaultSettings(): Settings {
  const target = new Date();
  target.setDate(target.getDate() + 21);
  return {
    deadlineEnabled: true,
    targetRole: "Applied Intuition · Founding SWE",
    targetDate: toDateOnly(target),
    weeklyHourGoal: 15,
    defaultPresetId: "25_5",
    customWorkMin: 40,
    customBreakMin: 8,
    fullscreenTimerOnStart: true,
  };
}

export function makeSeed(): AppState {
  const now = new Date().toISOString();

  const pillars: Pillar[] = [
    {
      id: "p-c-fundamentals",
      title: "C Fundamentals",
      description:
        "The C you actually write in systems interviews, not syntax drills.",
      lane: "technical",
      type: "course",
      stage: 1,
      createdAt: now,
    },
    {
      id: "p-memory",
      title: "Memory Management in C",
      description: "Ownership, layout, and the tools that catch what you miss.",
      lane: "technical",
      type: "course",
      stage: 1,
      createdAt: now,
    },
    {
      id: "p-data-structures",
      title: "Data Structures in C++",
      description: "Build the containers instead of calling them.",
      lane: "technical",
      type: "course",
      stage: 1,
      createdAt: now,
    },
    {
      id: "p-leetcode",
      title: "Medium/Hard LeetCode (Python)",
      description: "Medium and hard reps with a pattern, not a streak.",
      lane: "technical",
      type: "drill",
      stage: 2,
      createdAt: now,
    },
    {
      id: "p-cpp-practicals",
      title: "C++ Practicals",
      description: "Small, real C++ with tests and a review note.",
      lane: "technical",
      type: "drill",
      stage: 2,
      createdAt: now,
    },
    {
      id: "p-system-design",
      title: "System Design",
      description: "Practice answers with tradeoffs you can defend.",
      lane: "technical",
      type: "system_design",
      stage: 3,
      createdAt: now,
    },
    {
      id: "p-behavioral",
      title: "Non-Technical & Behavioral Rounds",
      description: "Stories, company context, and the human loop.",
      lane: "non_technical",
      type: "behavioral",
      stage: 3,
      createdAt: now,
    },
    {
      id: "p-capstone",
      title: "Role-Specific Project / AI Sprint",
      description: "One shipped artifact you can demo in two hours.",
      lane: "technical",
      type: "project",
      stage: 4,
      createdAt: now,
    },
  ];

  const course = (
    id: string,
    pillarId: string,
    title: string,
    moduleNumber: number,
  ): CourseItem => ({
    id,
    pillarId,
    type: "course",
    title,
    moduleNumber,
    completed: false,
    loggedMinutes: 0,
    createdAt: now,
  });

  const drill = (
    id: string,
    pillarId: string,
    title: string,
    difficulty: DrillItem["difficulty"],
    pattern: string,
    language: DrillItem["language"],
    sourceUrl?: string,
  ): DrillItem => ({
    id,
    pillarId,
    type: "drill",
    title,
    difficulty,
    pattern,
    language,
    needsReview: false,
    sourceUrl,
    completed: false,
    loggedMinutes: 0,
    createdAt: now,
  });

  const systemDesign = (
    id: string,
    title: string,
    keyTradeoffs: string,
  ): SystemDesignItem => ({
    id,
    pillarId: "p-system-design",
    type: "system_design",
    title,
    hasDiagram: false,
    mockCompleted: false,
    keyTradeoffs,
    completed: false,
    loggedMinutes: 0,
    createdAt: now,
  });

  const behavioral = (
    id: string,
    title: string,
    subType: BehavioralItem["subType"],
    prompt: string,
    bulletOutline: string,
  ): BehavioralItem => ({
    id,
    pillarId: "p-behavioral",
    type: "behavioral",
    title,
    subType,
    prompt,
    bulletOutline,
    completed: false,
    loggedMinutes: 0,
    createdAt: now,
  });

  const project = (
    id: string,
    title: string,
    milestoneOrder: number,
    acceptanceCriteria: string,
  ): ProjectItem => ({
    id,
    pillarId: "p-capstone",
    type: "project",
    title,
    milestoneOrder,
    acceptanceCriteria,
    demoReady: false,
    completed: false,
    loggedMinutes: 0,
    createdAt: now,
  });

  const items: PillarItem[] = [
    course("it-cfund-01", "p-c-fundamentals", "Toolchain: compile, link, debug", 1),
    course("it-cfund-02", "p-c-fundamentals", "Types, structs & memory layout", 2),
    course("it-cfund-03", "p-c-fundamentals", "Pointers, arrays & strings", 3),
    course("it-cfund-04", "p-c-fundamentals", "The preprocessor & header hygiene", 4),
    course("it-cfund-05", "p-c-fundamentals", "File I/O and error handling", 5),
    course("it-cfund-06", "p-c-fundamentals", "Build systems: Make and CMake", 6),
    course("it-cfund-07", "p-c-fundamentals", "Debugging with GDB and core dumps", 7),

    course("it-mem-01", "p-memory", "Stack vs heap, lifetime & ownership", 2),
    course("it-mem-02", "p-memory", "malloc / calloc / realloc patterns", 3),
    course("it-mem-03", "p-memory", "Leaks, double-free & use-after-free", 4),
    course("it-mem-04", "p-memory", "Valgrind & AddressSanitizer workflows", 5),
    course("it-mem-05", "p-memory", "Arena and pool allocators", 6),
    course("it-mem-06", "p-memory", "Profiling allocations under load", 7),

    course("it-ds-01", "p-data-structures", "Dynamic array with a growth policy", 1),
    course("it-ds-02", "p-data-structures", "Linked list and iterator basics", 2),
    course("it-ds-03", "p-data-structures", "Hash map with separate chaining", 3),
    course("it-ds-04", "p-data-structures", "Circular buffer for streaming data", 4),
    course("it-ds-05", "p-data-structures", "Binary tree traversals and balance", 5),
    course("it-ds-06", "p-data-structures", "Compose an LRU cache from your pieces", 6),

    drill(
      "it-lc-01",
      "p-leetcode",
      "LRU Cache",
      "Hard",
      "design / hash map + list",
      "Python",
      "https://leetcode.com/problems/lru-cache/",
    ),
    drill(
      "it-lc-02",
      "p-leetcode",
      "Course Schedule II",
      "Medium",
      "graphs / topological sort",
      "Python",
      "https://leetcode.com/problems/course-schedule-ii/",
    ),
    drill(
      "it-lc-03",
      "p-leetcode",
      "Word Ladder",
      "Hard",
      "graphs / BFS",
      "Python",
      "https://leetcode.com/problems/word-ladder/",
    ),
    drill(
      "it-lc-04",
      "p-leetcode",
      "Merge k Sorted Lists",
      "Hard",
      "heap / linked list",
      "Python",
      "https://leetcode.com/problems/merge-k-sorted-lists/",
    ),
    drill(
      "it-lc-05",
      "p-leetcode",
      "Search in Rotated Sorted Array",
      "Medium",
      "binary search",
      "Python",
      "https://leetcode.com/problems/search-in-rotated-sorted-array/",
    ),
    drill(
      "it-lc-06",
      "p-leetcode",
      "Kth Largest Element in an Array",
      "Medium",
      "heap / quickselect",
      "Python",
      "https://leetcode.com/problems/kth-largest-element-in-an-array/",
    ),

    drill(
      "it-cpp-01",
      "p-cpp-practicals",
      "Ring buffer with RAII semantics",
      "Practical",
      "memory / ownership",
      "C++",
    ),
    drill(
      "it-cpp-02",
      "p-cpp-practicals",
      "Thread-safe task scheduler",
      "Practical",
      "concurrency",
      "C++",
    ),
    drill(
      "it-cpp-03",
      "p-cpp-practicals",
      "A unique_ptr you can defend",
      "Practical",
      "memory / templates",
      "C++",
    ),
    drill(
      "it-cpp-04",
      "p-cpp-practicals",
      "Code review: undefined-behavior hotspots",
      "Practical",
      "review / safety",
      "C++",
    ),

    systemDesign(
      "it-sd-01",
      "Telemetry ingestion for an autonomy fleet",
      "Backpressure vs. batching; at-least-once delivery with dedupe keys.",
    ),
    systemDesign(
      "it-sd-02",
      "An MCAP log query API",
      "Time-range sharding vs. a columnar index; the latency budget for range scans.",
    ),
    systemDesign(
      "it-sd-03",
      "Real-time fleet state and alerts",
      "Pub/sub fan-out vs. an event log. Presence is derived, not stored.",
    ),
    systemDesign(
      "it-sd-04",
      "Rate limiting and backpressure patterns",
      "Token bucket at the edge; shed load before queues grow unbounded.",
    ),

    behavioral(
      "it-beh-01",
      "STAR: shipping under a hard deadline",
      "STAR Story",
      "Tell me about a time you delivered when the deadline moved up.",
      "Situation: scope was fixed and the deadline moved in.\nTask: cut without losing the demo.\nAction: sequenced the critical path, negotiated one cut, demoed daily.\nResult: shipped on the new date with no regressions.",
    ),
    behavioral(
      "it-beh-02",
      "STAR: disagreeing with a senior engineer",
      "STAR Story",
      "Tell me about a technical disagreement and how it resolved.",
      "Situation: a senior engineer chose an approach you doubted.\nTask: make the decision on evidence, not seniority.\nAction: wrote the two options down, ran a small benchmark.\nResult: the data changed the plan without a contest of egos.",
    ),
    behavioral(
      "it-beh-03",
      "STAR: debugging a production incident",
      "STAR Story",
      "Walk me through the hardest production bug you have owned.",
      "Situation: a failure that hid behind healthy dashboards.\nTask: restore service and find the real cause.\nAction: timeline, blast radius, one hypothesis at a time.\nResult: fix, regression test, and a monitor that would catch it earlier.",
    ),
    behavioral(
      "it-beh-04",
      "Applied Intuition & the autonomy stack",
      "Company Research",
      "What does the team build, who uses it, and where does integration hurt?",
      "Products: simulation, validation, telemetry.\nIntegration surface: sensors, vehicle interfaces, APIs.\nSignal: debugging across boundaries, not just writing code.",
    ),
    behavioral(
      "it-beh-05",
      "Recruiter follow-up after the screen",
      "Outreach",
      "Draft a 120-word follow-up that adds one concrete detail.",
      "Reference the specific team problem.\nConnect it to one thing you built.\nAsk for the next step, not for reassurance.",
    ),
    behavioral(
      "it-beh-06",
      "Full behavioral mock",
      "Mock",
      "Run the five-question loop on a timer and score each answer.",
      "One story per value: ownership, conflict, failure, ambiguity, impact.\nKeep each answer under two minutes.\nWrite down the weakest transition.",
    ),
    behavioral(
      "it-beh-07",
      "Reading: Staff Engineer, chapter 2",
      "Reading",
      "Read for two stories the chapter suggests about technical judgment.",
      "What decision did the engineer own?\nWhat did they know that others did not?\nWhere is the same pattern in your own work?",
    ),

    project(
      "it-capstone-01",
      "Repo setup, CI and fixtures",
      1,
      "A clean clone builds in one command and deterministic fixtures are checked in.",
    ),
    project(
      "it-capstone-02",
      "Telemetry / MCAP ingestion",
      2,
      "A 2 GB bag ingests under 60 seconds; malformed chunks fail loudly.",
    ),
    project(
      "it-capstone-03",
      "Query API and dashboard endpoint",
      3,
      "Time-range queries answer under 200 ms; pagination and schema are documented.",
    ),
    project(
      "it-capstone-04",
      "Timed two-hour AI-assisted demo",
      4,
      "A stranger can run the demo from the README in under five minutes.",
    ),
  ];

  return {
    version: 1,
    settings: defaultSettings(),
    activeFocus: {
      technicalPillarId: "p-c-fundamentals",
      nonTechnicalPillarId: "p-behavioral",
    },
    pillars,
    items,
    sessions: [],
  };
}
