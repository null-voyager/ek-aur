export const MUSCLES = ["legs", "back", "chest", "shoulders", "arms", "core"] as const;
export type Muscle = typeof MUSCLES[number];
export type Place = "gym" | "home";
export type Move = {
  id: string; name: string; place: Place | "both"; muscle: Muscle; also?: Muscle[]; unit: "reps" | "secs";
  from: number; to: number; sets: number; kg?: number; step?: number; harder?: string; warm?: boolean; side?: boolean; cue: string;
};
const g = (id: string, name: string, muscle: Muscle, from: number, to: number, kg: number, step: number, cue: string, also: Muscle[] = []): Move =>
  ({ id, name, place: "gym", muscle, also, unit: "reps", from, to, sets: 3, kg, step, cue });
const b = (id: string, name: string, place: "home" | "both", muscle: Muscle, from: number, to: number, cue: string, more: Partial<Move> = {}): Move =>
  ({ id, name, place, muscle, unit: "reps", from, to, sets: 3, cue, ...more });

/** The checked list. Jugnu can only ever pick from here. Order matters: the simplest comes first. */
export const MOVES: Move[] = [
  b("arm_circles", "Arm circles", "both", "shoulders", 10, 10, "Slow, big circles. Then the other way.", { warm: true, sets: 1 }),
  b("march", "March in place", "both", "legs", 30, 30, "Lift your knees and let your arms swing.", { warm: true, sets: 1, unit: "secs" }),
  b("cat_cow", "Cat cow", "both", "back", 8, 8, "On hands and knees, round your back, then let it dip.", { warm: true, sets: 1 }),

  g("leg_press", "Leg press", "legs", 8, 12, 40, 5, "Feet shoulder wide. Don't lock your knees at the top."),
  g("goblet_squat", "Goblet squat", "legs", 8, 12, 8, 2, "Hold the dumbbell at your chest. Sit down between your knees.", ["core"]),
  g("leg_curl", "Leg curl", "legs", 10, 14, 15, 2.5, "Pull slowly, let go even slower."),
  g("leg_extension", "Leg extension", "legs", 10, 14, 15, 2.5, "Pause for a moment at the top."),
  g("lat_pulldown", "Lat pulldown", "back", 8, 12, 25, 2.5, "Pull the bar to your chest, never behind your neck.", ["arms"]),
  g("cable_row", "Cable row", "back", 8, 12, 25, 2.5, "Sit tall and pull your elbows back.", ["arms"]),
  g("dumbbell_row", "Dumbbell row", "back", 8, 12, 8, 2, "One hand on the bench. Pull the weight to your hip.", ["arms"]),
  g("bench_press", "Bench press", "chest", 8, 12, 20, 2.5, "Feet on the floor. Lower the bar to mid chest. Ask someone to spot you.", ["arms"]),
  g("chest_press", "Chest press", "chest", 8, 12, 20, 2.5, "Push out, then come back slowly.", ["arms"]),
  g("dumbbell_press", "Dumbbell press", "chest", 8, 12, 7.5, 2.5, "Lower until your elbows are level with the bench.", ["arms"]),
  g("chest_fly", "Chest fly", "chest", 10, 14, 15, 2.5, "Hug a big tree. Keep your elbows slightly bent."),
  g("shoulder_press", "Shoulder press", "shoulders", 8, 12, 5, 2.5, "Push up without arching your back.", ["arms"]),
  g("lateral_raise", "Lateral raise", "shoulders", 10, 14, 3, 1, "Lift to shoulder height, not higher."),
  g("face_pull", "Face pull", "shoulders", 10, 14, 10, 2.5, "Pull the rope to your forehead, elbows high.", ["back"]),
  g("biceps_curl", "Biceps curl", "arms", 10, 14, 5, 1, "Keep your elbows by your sides. No swinging."),
  g("triceps_pushdown", "Triceps pushdown", "arms", 10, 14, 10, 2.5, "Only your forearms move."),
  g("hammer_curl", "Hammer curl", "arms", 10, 14, 5, 1, "Thumbs up all the way."),

  b("chair_squat", "Chair squat", "home", "legs", 8, 12, "Sit back until you touch the chair, then stand.", { harder: "squat" }),
  b("squat", "Squat", "both", "legs", 10, 15, "Heels down, chest up.", { harder: "split_squat" }),
  b("split_squat", "Split squat", "both", "legs", 6, 12, "One foot forward. Go straight down. Same on both sides.", { side: true }),
  b("glute_bridge", "Glute bridge", "both", "legs", 10, 15, "Lie down, push through your heels, squeeze at the top.", { harder: "single_bridge" }),
  b("single_bridge", "One-leg bridge", "both", "legs", 6, 12, "One foot in the air. Keep your hips level.", { side: true }),
  b("wall_sit", "Wall sit", "home", "legs", 20, 45, "Back flat on the wall, as if on a chair.", { unit: "secs", sets: 2 }),
  b("calf_raise", "Calf raise", "both", "legs", 12, 20, "Hold the wall. Up on your toes, down slowly."),
  b("back_lift", "Back lift", "both", "back", 8, 12, "Lie on your front. Lift your chest a little and hold for a second."),
  b("snow_angel", "Reverse snow angel", "home", "back", 8, 12, "Lie on your front and sweep your arms from hips to head."),
  b("wall_pull", "Wall squeeze", "home", "back", 8, 12, "Back to the wall. Push your elbows into it and hold for a second."),
  b("wall_pushup", "Wall push-up", "home", "chest", 8, 15, "Hands on the wall, body straight as a plank.", { harder: "knee_pushup", also: ["arms"] }),
  b("knee_pushup", "Knee push-up", "home", "chest", 6, 12, "Knees down, hips in line. Chest to the floor.", { harder: "pushup", also: ["arms"] }),
  b("pushup", "Push-up", "both", "chest", 5, 15, "One straight line from head to heels.", { also: ["arms"] }),
  b("wall_slide", "Wall slide", "home", "shoulders", 8, 12, "Back to the wall. Slide your arms up and down like a cactus."),
  b("shoulder_tap", "Shoulder taps", "both", "shoulders", 10, 16, "Hands on the floor, knees down if you need. Tap each shoulder.", { also: ["core"] }),
  b("pike_pushup", "Pike push-up", "both", "shoulders", 5, 10, "Hips high. Lower your head between your hands.", { also: ["arms"] }),
  b("chair_dip", "Chair dip", "home", "arms", 6, 12, "Use a chair that can't slide. Bend your elbows straight back.", { also: ["shoulders"] }),
  b("close_pushup", "Close wall push-up", "home", "arms", 8, 14, "Hands close together. Elbows brush your ribs.", { also: ["chest"] }),

  b("plank", "Plank", "both", "core", 20, 60, "Squeeze your belly. Don't let your hips drop.", { unit: "secs", sets: 2 }),
  b("dead_bug", "Dead bug", "both", "core", 8, 12, "Lie on your back. Lower the opposite arm and leg, slowly.", { sets: 2 }),
  b("bird_dog", "Bird dog", "both", "core", 8, 12, "On hands and knees. Reach one arm and the opposite leg.", { sets: 2 }),
];
const BY = new Map(MOVES.map(m => [m.id, m]));
export const getMove = (id: string) => BY.get(id);
