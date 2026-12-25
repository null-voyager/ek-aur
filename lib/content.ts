import type { MoveId } from "./reps";
export type T = [hi: string, en: string];
export type Step =
  | { k: "learn"; title: T; body: T }
  | { k: "quiz"; q: T; opts: T[]; a: number; why: T }
  | { k: "move"; move: MoveId; reps: number; tip: T }
  | { k: "hold"; name: T; secs: number; tip: T };
export type Lesson = { id: string; title: T; steps: Step[] };
export type Unit = { title: T; sub: T; color: string; lessons: Lesson[] };

export const MOVES: Record<MoveId, T> = {
  squat: ["Squat", "Squat"], jack: ["Jumping jack", "Jumping jack"],
  wallpush: ["Deewar push-up", "Wall push-up"], lunge: ["Lunge", "Lunge"],
};
const squat = (reps: number): Step => ({ k: "move", move: "squat", reps, tip: ["Kursi pe baithne jaisa. Edi zameen pe.", "Like sitting on a chair. Heels down."] });
const jack = (reps: number): Step => ({ k: "move", move: "jack", reps, tip: ["Haath upar, pair bahar, wapas.", "Arms up, feet out, and back."] });
const push = (reps: number): Step => ({ k: "move", move: "wallpush", reps, tip: ["Camera ko side dikhao. Body seedhi.", "Stand side-on to the camera. Body straight."] });
const lunge = (reps: number): Step => ({ k: "move", move: "lunge", reps, tip: ["Side se khade ho. Dheere neeche.", "Stand side-on. Go down slowly."] });

export const UNITS: Unit[] = [
  { title: ["Baithna seekho", "Learn to sit"], sub: ["Squats, sahi tareeke se", "Squats, done right"], color: "#F28A0F", lessons: [
    { id: "s1", title: ["Pehla squat", "First squat"], steps: [
      { k: "learn", title: ["Squat matlab kursi", "A squat is a chair"], body: ["Pair kandhon jitne khule. Peeche baitho jaise kursi ho. Phir khade ho jao.", "Feet shoulder-width apart. Sit back as if onto a chair. Then stand up."] },
      { k: "quiz", q: ["Squat mein edi kahan rahegi?", "Where do your heels stay in a squat?"], opts: [["Hawa mein", "In the air"], ["Zameen pe", "On the floor"], ["Ek upar, ek neeche", "One up, one down"]], a: 1, why: ["Edi zameen pe ho toh balance bana rehta hai.", "Heels down keeps you balanced."] },
      squat(5) ] },
    { id: "s2", title: ["Ghutne kahan?", "Where do knees go?"], steps: [
      { k: "quiz", q: ["Ghutne kis taraf jaane chahiye?", "Which way should your knees point?"], opts: [["Andar ki taraf", "Inwards"], ["Panjon ki taraf", "The same way as your toes"], ["Kahin bhi", "Anywhere"]], a: 1, why: ["Ghutne aur panje ek hi disha mein.", "Knees and toes point the same way."] },
      jack(8), squat(6) ] },
    { id: "s3", title: ["Saans ka khel", "The breathing game"], steps: [
      { k: "learn", title: ["Upar aate hue saans chhodo", "Breathe out on the way up"], body: ["Neeche jaate hue saans lo, upar aate hue chhodo. Saans rokni nahi hai.", "Breathe in going down, out coming up. Don't hold your breath."] },
      squat(6),
      { k: "quiz", q: ["Upar aate hue kya karna hai?", "What do you do on the way up?"], opts: [["Saans chhodna", "Breathe out"], ["Saans rokna", "Hold your breath"], ["Phone dekhna", "Check your phone"]], a: 0, why: ["Zor lagate waqt saans chhodo.", "Breathe out on the effort."] },
      squat(6) ] } ] },
  { title: ["Dhakka do", "Push it"], sub: ["Deewar se shuru", "Start with a wall"], color: "#D92F6B", lessons: [
    { id: "p1", title: ["Deewar se dosti", "Befriend the wall"], steps: [
      { k: "learn", title: ["Pehle deewar, phir zameen", "Wall first, floor later"], body: ["Haath deewar pe, kandhon ki height pe. Seena deewar ke paas lao, phir dhakka do.", "Hands on the wall at shoulder height. Bring your chest close, then push away."] },
      push(6) ] },
    { id: "p2", title: ["Seedhi line", "Straight line"], steps: [
      { k: "quiz", q: ["Push-up mein body kaisi honi chahiye?", "What shape is your body in a push-up?"], opts: [["Kele jaisi", "Like a banana"], ["Seedhi line", "A straight line"], ["Sawaal ka nishaan", "A question mark"]], a: 1, why: ["Sar se edi tak ek line.", "One line from head to heels."] },
      push(8), jack(8) ] },
    { id: "p3", title: ["Dard ya mehnat?", "Pain or effort?"], steps: [
      { k: "quiz", q: ["Ghutne mein tez chubhan hui. Kya karoge?", "You feel a sharp pain in your knee. What now?"], opts: [["Rukunga", "Stop"], ["Do aur reps", "Two more reps"], ["Speed badhaunga", "Go faster"]], a: 0, why: ["Tez dard matlab ruk jao. Hamesha.", "Sharp pain means stop. Always."] },
      push(8), squat(8) ] } ] },
  { title: ["Tik ke raho", "Hold steady"], sub: ["Core aur balance", "Core and balance"], color: "#12867F", lessons: [
    { id: "c1", title: ["Plank, bas 15 second", "Plank, just 15 seconds"], steps: [
      { k: "learn", title: ["Plank matlab table", "A plank is a table"], body: ["Kohni kandhon ke neeche. Kamar na upar, na neeche.", "Elbows under shoulders. Hips not too high, not sagging."] },
      { k: "hold", name: ["Plank", "Plank"], secs: 15, tip: ["Saans lete raho.", "Keep breathing."] } ] },
    { id: "c2", title: ["Ek kadam aage", "One step forward"], steps: [ lunge(6),
      { k: "quiz", q: ["Do sets ke beech kya karna chahiye?", "What should you do between sets?"], opts: [["Thoda aaram", "Rest a little"], ["Turant agla", "Go again instantly"], ["Reels", "Reels"]], a: 0, why: ["Aaram se agla set behtar hota hai.", "Rest makes the next set better."] },
      { k: "hold", name: ["Plank", "Plank"], secs: 20, tip: ["Kamar seedhi.", "Hips level."] } ] },
    { id: "c3", title: ["Poora workout", "The full workout"], steps: [ jack(10), squat(8), push(8), lunge(6), { k: "hold", name: ["Plank", "Plank"], secs: 20, tip: ["Aakhri 20 second.", "Last 20 seconds."] } ] } ] },
];
export const LESSONS = UNITS.flatMap(u => u.lessons);
