"use client";

import { useState } from "react";

const STEPS = [
  {
    title: "Welcome to inbox training",
    body: "Each session is 5 messages written for your school and organization. Some are phishing and some are completely legitimate, just like a real inbox. Your job is to tell them apart.",
  },
  {
    title: "Read it like it's real",
    body: "Each message appears in a mock inbox or phone. Check the sender's full address, the subject, and what the message wants you to do. Hover over (or tap) links to see where they actually lead; the real destination appears in the bottom corner.",
  },
  {
    title: "Flag what looks suspicious",
    body: "Click any part of the message that seems off, like a sender address, a link, or a sentence. It turns yellow with a flag. Click it again to unflag. You earn points for each real red flag you catch, and lose a few for flagging normal text.",
  },
  {
    title: "Make the call",
    body: "When you're ready, choose \"Report as phishing\" or \"It's legitimate\". Trusting a phishing message scores zero, because that's the mistake that costs people money.",
  },
  {
    title: "Learn from every message",
    body: "After each answer you'll see every red flag explained, what you caught and missed, and how to check a message like it safely. Your scores show up on your dashboard, and on your organizer's team view if you're in an organization.",
  },
];

export default function Tour({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="modal">
        <div className="step-count">
          Step {step + 1} of {STEPS.length}
        </div>
        <h2 id="tour-title">{s.title}</h2>
        <p>{s.body}</p>
        <div className="modal-foot">
          <div className="dots" aria-hidden="true">
            {STEPS.map((_, i) => (
              <span key={i} className={i === step ? "on" : ""} />
            ))}
          </div>
          <div className="btn-row">
            {step === 0 ? (
              <button type="button" className="btn secondary sm" onClick={onClose}>
                Skip
              </button>
            ) : (
              <button type="button" className="btn secondary sm" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            <button type="button" className="btn sm" onClick={() => (last ? onClose() : setStep(step + 1))}>
              {last ? "Start training" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
