import type { Design } from "@/lib/types";

function B(id: string, title: string, prompt: string, guidance: string, probes: [string, string][]): Design {
  return {
    id: `d-beh-${id}`, area: "craft", topic: "behavioral", title, tier: 2, est: 20, prompt,
    stages: [{ key: "star", title: "Your STAR answer", ask: "Write your answer as you would say it: Situation, Task, Action, Result, Learning. Aim for 2–3 minutes of speech (250–400 words).", model: guidance }],
    steer: probes,
    pitfalls: ["Too much context", "'We' instead of 'I' for actions", "No numbers in the result", "No reflection"],
  };
}

export const behavioralPrompts: Design[] = [
  B("challenge", "Hardest technical challenge", "Tell me about the most technically challenging project you have worked on.",
    "**Strong answers:** make the difficulty concrete (scale, ambiguity, constraints), show options you considered and why you chose one, your specific contribution, measurable outcome, and what you would do differently. **Weak:** listing technologies; describing the team's work without your role.",
    [["'Why was that the right trade-off?'", "Name the alternatives and the cost you accepted"], ["'What would you change in hindsight?'", "A specific design or process change, not 'nothing'"]]),
  B("conflict", "Disagreement with a teammate or manager", "Tell me about a time you disagreed with a colleague. How did you handle it?",
    "**Strong:** understand their position first, bring data or a prototype, find the shared goal, agree on a decision process, commit fully to the outcome, relationship preserved. **Weak:** winning the argument, escalating early, or avoiding the conflict.",
    [["'What was their perspective?'", "Show you can articulate it fairly"], ["'What if they had not been convinced?'", "Disagree and commit; escalate only on user/safety impact"]]),
  B("failure", "A failure or production incident", "Tell me about a time you failed or caused an incident.",
    "**Strong:** a real failure with consequences, immediate ownership (mitigation first), blameless root-cause analysis, systemic fix (tests, alerts, process), and evidence you behave differently now. **Weak:** a humble-brag or a failure that was someone else's fault.",
    [["'How did you communicate it?'", "Early, factual, with a mitigation plan"], ["'What changed afterwards?'", "A concrete guardrail that still exists"]]),
  B("ambiguity", "Dealing with ambiguity", "Describe a time you had to deliver with unclear requirements.",
    "**Strong:** you identified the unknowns, talked to users/stakeholders, wrote down assumptions, proposed a small first milestone to learn, iterated. **Weak:** waiting for clarity or building the wrong thing confidently.",
    [["'How did you decide what to build first?'", "Risk/learning-driven prioritisation"], ["'What assumption turned out wrong?'", "And how cheaply you found out"]]),
  B("leadership", "Leading without authority", "Tell me about a time you led an effort without being the formal lead.",
    "**Strong:** you noticed a problem nobody owned, built alignment (doc, demo, data), enabled others, shared credit, and the result outlived your involvement. **Weak:** doing everything yourself.",
    [["'How did you get buy-in from a sceptical person?'", "Their incentives, small asks, evidence"], ["'How did you handle someone not delivering?'", "Private, specific, supportive, then escalate transparently"]]),
  B("mentoring", "Helping someone grow", "Tell me about a time you helped a teammate improve.",
    "**Strong:** specific person and gap, how you adapted to them (pairing, reviews, stretch task), their measurable growth, what you learned about teaching. **Weak:** 'I reviewed their code'.",
    [["'How did you give difficult feedback?'", "Specific, timely, about behaviour, with support"]]),
  B("deadline", "Trade-offs under a tight deadline", "Describe a time you had to make a trade-off between quality and speed.",
    "**Strong:** explicit options and risks, what you cut and what you refused to cut (correctness, security), stakeholder agreement, follow-up debt paid. **Weak:** heroics and overtime as the answer.",
    [["'How did you make sure the debt was paid?'", "Tracked, scheduled, owner assigned"]]),
  B("feedback", "Receiving hard feedback", "Tell me about critical feedback you received and what you did with it.",
    "**Strong:** real feedback that stung, you sought specifics, changed a behaviour, and can point to evidence of the change. **Weak:** feedback that is secretly a strength.",
    [["'Did you agree with it at the time?'", "Honest initial reaction, then reflection"]]),
];
